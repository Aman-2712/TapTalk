"""Per-user adaptability & BLINK profile persistence API (MySQL / SQLite)."""
from __future__ import annotations

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.orm import UserAdaptabilityProfile, UserEmergencyContact

router = APIRouter(prefix="/adaptability", tags=["adaptability"])


class EmergencyContactSchema(BaseModel):
    id: str
    name: str
    relation: str = "Caregiver"
    phone: str
    order_index: int = 1


class AdaptabilityPayload(BaseModel):
    display_name: str = "User"
    preferred_language: str = "en"
    blink_mode: str = "binocular"
    confirm_mode: str = "blink"
    dwell_ms: int = 900
    repeat_seconds: int = 5
    baseline_head: dict = Field(default_factory=dict)
    calibration_poly: dict = Field(default_factory=dict)
    need_importance: dict = Field(default_factory=dict)
    custom_needs: list = Field(default_factory=list)
    contacts: list[EmergencyContactSchema] = Field(default_factory=list)


@router.get("/{user_id}", response_model=AdaptabilityPayload)
async def get_user_adaptability(
    user_id: str,
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(
        select(UserAdaptabilityProfile).where(
            UserAdaptabilityProfile.user_id == user_id
        )
    )
    prof = res.scalar_one_or_none()
    contacts_res = await db.execute(
        select(UserEmergencyContact)
        .where(UserEmergencyContact.user_id == user_id)
        .order_by(UserEmergencyContact.order_index)
    )
    contacts = contacts_res.scalars().all()

    if not prof:
        return AdaptabilityPayload()

    return AdaptabilityPayload(
        display_name=prof.display_name,
        preferred_language=prof.preferred_language,
        blink_mode=prof.blink_mode,
        confirm_mode=prof.confirm_mode,
        dwell_ms=prof.dwell_ms,
        repeat_seconds=prof.repeat_seconds,
        baseline_head=prof.baseline_head or {},
        calibration_poly=prof.calibration_poly or {},
        need_importance=prof.need_importance or {},
        custom_needs=prof.custom_needs or [],
        contacts=[
            EmergencyContactSchema(
                id=c.id,
                name=c.name,
                relation=c.relation,
                phone=c.phone,
                order_index=c.order_index,
            )
            for c in contacts
        ],
    )


@router.put("/{user_id}", response_model=AdaptabilityPayload)
async def save_user_adaptability(
    user_id: str,
    body: AdaptabilityPayload,
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(
        select(UserAdaptabilityProfile).where(
            UserAdaptabilityProfile.user_id == user_id
        )
    )
    prof = res.scalar_one_or_none()
    if prof is None:
        prof = UserAdaptabilityProfile(user_id=user_id)
        db.add(prof)

    prof.display_name = body.display_name
    prof.preferred_language = body.preferred_language
    prof.blink_mode = body.blink_mode
    prof.confirm_mode = body.confirm_mode
    prof.dwell_ms = body.dwell_ms
    prof.repeat_seconds = body.repeat_seconds
    prof.baseline_head = body.baseline_head
    prof.calibration_poly = body.calibration_poly
    prof.need_importance = body.need_importance
    prof.custom_needs = body.custom_needs

    if body.contacts:
        await db.execute(
            delete(UserEmergencyContact).where(
                UserEmergencyContact.user_id == user_id
            )
        )
        for idx, c in enumerate(body.contacts[:6], start=1):
            db.add(
                UserEmergencyContact(
                    id=f"{user_id}:{c.id}"[:64],
                    user_id=user_id,
                    name=c.name,
                    relation=c.relation,
                    phone=c.phone,
                    order_index=idx,
                )
            )

    await db.commit()
    return body
