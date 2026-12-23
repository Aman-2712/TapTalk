"""Real caregiver alert dispatch API (Resend Email + Fast2SMS / Twilio SMS + Audit Log)."""
from __future__ import annotations

import asyncio
import smtplib
import uuid
from email.message import EmailMessage
import httpx
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db
from app.models.orm import AuditLog

router = APIRouter(prefix="/alerts", tags=["alerts"])


class AlertContactIn(BaseModel):
    name: str
    phone: str


class AlertDispatchRequest(BaseModel):
    need_label: str
    spoken_message: str
    chime_pattern: str = "urgent"
    source: str = "Blink"
    contacts: list[AlertContactIn] = Field(default_factory=list)
    emails: list[str] = Field(default_factory=list)


class ChannelStatus(BaseModel):
    channel: str
    status: str  # "SENT" | "NOT_CONFIGURED" | "FAILED"
    detail: str


class AlertDispatchResponse(BaseModel):
    alert_id: str
    need_label: str
    channels: list[ChannelStatus]


@router.post("/dispatch", response_model=AlertDispatchResponse)
async def dispatch_caregiver_alert(
    body: AlertDispatchRequest,
    db: AsyncSession = Depends(get_db),
):
    settings = get_settings()
    alert_id = str(uuid.uuid4())
    channels: list[ChannelStatus] = []

    phones = [
        "".join(ch for ch in c.phone if ch.isdigit())[-10:]
        for c in body.contacts
        if len("".join(ch for ch in c.phone if ch.isdigit())) >= 10
    ]

    # 1. SMS Dispatch (Fast2SMS for Indian numbers or Twilio)
    sms_text = f"TapTalk Alert ({body.need_label}): {body.spoken_message} [Via {body.source}]"
    if settings.fast2sms_api_key and phones:
        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                resp = await client.post(
                    "https://www.fast2sms.com/dev/bulkV2",
                    headers={"authorization": settings.fast2sms_api_key},
                    json={
                        "route": "q",
                        "message": sms_text[:160],
                        "numbers": ",".join(phones),
                    },
                )
            if resp.status_code == 200 and resp.json().get("return") is True:
                channels.append(
                    ChannelStatus(
                        channel="sms_fast2sms",
                        status="SENT",
                        detail=f"Dispatched SMS to {len(phones)} numbers",
                    )
                )
            else:
                channels.append(
                    ChannelStatus(
                        channel="sms_fast2sms",
                        status="FAILED",
                        detail=f"HTTP {resp.status_code}: {resp.text[:140]}",
                    )
                )
        except Exception as exc:
            channels.append(
                ChannelStatus(channel="sms_fast2sms", status="FAILED", detail=str(exc))
            )
    elif (
        settings.twilio_account_sid
        and settings.twilio_from_number
        and phones
        and (
            (settings.twilio_api_key_sid and settings.twilio_api_key_secret)
            or settings.twilio_auth_token
        )
    ):
        sent_count = 0
        last_err = ""
        auth_pair = (
            (settings.twilio_api_key_sid, settings.twilio_api_key_secret)
            if settings.twilio_api_key_sid and settings.twilio_api_key_secret
            else (settings.twilio_account_sid, settings.twilio_auth_token)
        )
        try:
            async with httpx.AsyncClient(
                timeout=8.0,
                auth=auth_pair,
            ) as client:
                for p in phones:
                    to_num = f"+91{p}" if len(p) == 10 else p
                    resp = await client.post(
                        f"https://api.twilio.com/2010-04-01/Accounts/{settings.twilio_account_sid}/Messages.json",
                        data={
                            "From": settings.twilio_from_number,
                            "To": to_num,
                            "Body": sms_text,
                        },
                    )
                    if resp.status_code in (200, 201):
                        sent_count += 1
                    else:
                        last_err = resp.text[:120]
            channels.append(
                ChannelStatus(
                    channel="sms_twilio",
                    status="SENT" if sent_count > 0 else "FAILED",
                    detail=f"Sent {sent_count}/{len(phones)} SMS" + (f" ({last_err})" if last_err else ""),
                )
            )
        except Exception as exc:
            channels.append(
                ChannelStatus(channel="sms_twilio", status="FAILED", detail=str(exc))
            )
    else:
        channels.append(
            ChannelStatus(
                channel="sms",
                status="NOT_CONFIGURED",
                detail="Add FAST2SMS_API_KEY or TWILIO_* in backend/.env to send real SMS",
            )
        )

    # 2A. Gmail SMTP Dispatch (delivers directly to ALL caregiver emails with zero sandbox limit)
    target_emails = list(
        dict.fromkeys(
            [e.strip() for e in body.emails if e.strip()]
            + [e.strip() for e in settings.caregiver_alert_emails.split(",") if e.strip()]
        )
    )
    if settings.gmail_user and settings.gmail_app_password and target_emails:
        def _send_gmail() -> None:
            msg = EmailMessage()
            msg["Subject"] = f"🚨 TapTalk Caregiver Alert: {body.need_label}"
            msg["From"] = f"TapTalk Alerts <{settings.gmail_user}>"
            msg["To"] = ", ".join(target_emails)
            msg.set_content(
                f"TapTalk — Powered By Blink Alert\n\n"
                f"Need: {body.need_label}\n"
                f"Message: {body.spoken_message}\n"
                f"Trigger: {body.source}\n"
                f"Contacts Notified: {', '.join(phones)}\n"
            )
            msg.add_alternative(
                f"<h2>TapTalk — Powered By Blink Alert</h2>"
                f"<p><strong>Need:</strong> {body.need_label}</p>"
                f"<p><strong>Message:</strong> {body.spoken_message}</p>"
                f"<p><strong>Trigger:</strong> {body.source}</p>"
                f"<p><strong>Contacts Notified:</strong> {', '.join(phones)}</p>",
                subtype="html",
            )
            with smtplib.SMTP_SSL("smtp.gmail.com", 465, timeout=10) as server:
                server.login(settings.gmail_user, settings.gmail_app_password.replace(" ", ""))
                server.send_message(msg)

        try:
            await asyncio.to_thread(_send_gmail)
            channels.append(
                ChannelStatus(
                    channel="gmail_smtp",
                    status="SENT",
                    detail=f"Sent directly to all {len(target_emails)} emails: {', '.join(target_emails)}",
                )
            )
        except Exception as exc:
            channels.append(
                ChannelStatus(channel="gmail_smtp", status="FAILED", detail=str(exc))
            )

    # 2B. Resend Email Alert Dispatch
    if settings.resend_api_key and target_emails:
        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                resp = await client.post(
                    "https://api.resend.com/emails",
                    headers={
                        "Authorization": f"Bearer {settings.resend_api_key}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "from": settings.resend_from_email,
                        "to": target_emails,
                        "subject": f"🚨 TapTalk Caregiver Alert: {body.need_label}",
                        "html": (
                            f"<h2>TapTalk — Powered By Blink Alert</h2>"
                            f"<p><strong>Need:</strong> {body.need_label}</p>"
                            f"<p><strong>Message:</strong> {body.spoken_message}</p>"
                            f"<p><strong>Trigger:</strong> {body.source}</p>"
                            f"<p><strong>Contacts Notified:</strong> {', '.join(phones)}</p>"
                        ),
                    },
                )
                if resp.status_code == 403 and len(target_emails) > 1:
                    resp = await client.post(
                        "https://api.resend.com/emails",
                        headers={
                            "Authorization": f"Bearer {settings.resend_api_key}",
                            "Content-Type": "application/json",
                        },
                        json={
                            "from": settings.resend_from_email,
                            "to": [target_emails[0]],
                            "subject": f"🚨 TapTalk Caregiver Alert: {body.need_label}",
                            "html": (
                                f"<h2>TapTalk — Powered By Blink Alert</h2>"
                                f"<p><strong>Need:</strong> {body.need_label}</p>"
                                f"<p><strong>Message:</strong> {body.spoken_message}</p>"
                                f"<p><strong>Trigger:</strong> {body.source}</p>"
                                f"<p><strong>Contacts Notified:</strong> {', '.join(phones)}</p>"
                                f"<p><strong>Configured Team Emails:</strong> {', '.join(target_emails)}</p>"
                            ),
                        },
                    )
            if resp.status_code in (200, 201):
                channels.append(
                    ChannelStatus(
                        channel="resend_email",
                        status="SENT",
                        detail=f"Resend alert sent (team: {', '.join(target_emails)})",
                    )
                )
            else:
                channels.append(
                    ChannelStatus(
                        channel="resend_email",
                        status="FAILED",
                        detail=f"HTTP {resp.status_code}: {resp.text[:140]}",
                    )
                )
        except Exception as exc:
            channels.append(
                ChannelStatus(channel="resend_email", status="FAILED", detail=str(exc))
            )
    else:
        channels.append(
            ChannelStatus(
                channel="resend_email",
                status="NOT_CONFIGURED",
                detail="Add RESEND_API_KEY and CAREGIVER_ALERT_EMAILS in backend/.env",
            )
        )

    # 3. Record immutable audit entry in SQLite/PostgreSQL
    try:
        db.add(
            AuditLog(
                id=alert_id,
                event_type="caregiver_alert_dispatch",
                actor=body.source,
                target_type="emergency_contacts",
                target_id=",".join(phones)[:36] if phones else None,
                payload={
                    "need_label": body.need_label,
                    "phones": phones,
                    "channels": [c.model_dump() for c in channels],
                },
            )
        )
        await db.commit()
    except Exception:
        await db.rollback()

    return AlertDispatchResponse(
        alert_id=alert_id,
        need_label=body.need_label,
        channels=channels,
    )
