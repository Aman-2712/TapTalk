"""
Audit trail — records all significant events.
Writes to audit_logs table. Never logs sensitive data.
"""
from __future__ import annotations

import uuid
from datetime import datetime

from app.core.logging_config import get_logger

logger = get_logger(__name__)

# In-memory buffer for cases when DB is unavailable
_audit_buffer: list[dict] = []


async def record_audit_event(
    event_type: str,
    actor: str | None = None,
    target_type: str | None = None,
    target_id: str | None = None,
    payload: dict | None = None,
    ip_address: str | None = None,
) -> str:
    """
    Record an audit event. Returns the event ID.
    Falls back to in-memory buffer if DB is unavailable.
    """
    event_id = str(uuid.uuid4())
    event = {
        "id": event_id,
        "event_type": event_type,
        "actor": actor,
        "target_type": target_type,
        "target_id": target_id,
        "payload": payload or {},
        "ip_address": ip_address,
        "created_at": datetime.utcnow().isoformat(),
    }

    logger.info("audit_event", **{k: v for k, v in event.items() if k != "payload"})

    try:
        from app.core.database import AsyncSessionLocal
        from app.models.orm import AuditLog

        async with AsyncSessionLocal() as session:
            log = AuditLog(
                id=event_id,
                event_type=event_type,
                actor=actor,
                target_type=target_type,
                target_id=target_id,
                payload=payload or {},
                ip_address=ip_address,
            )
            session.add(log)
            await session.commit()
    except Exception as exc:
        logger.warning("audit_db_write_failed", error=str(exc), event_id=event_id)
        _audit_buffer.append(event)

    return event_id
