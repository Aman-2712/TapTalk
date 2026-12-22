"""
Safety: incident logger.
Records safety rejections and fallback activations.
"""
from __future__ import annotations

from app.core.logging_config import get_logger
from app.infrastructure.audit_trail import record_audit_event

logger = get_logger(__name__)


async def log_safety_incident(
    session_id: str,
    incident_type: str,
    reason: str,
    metadata: dict | None = None,
) -> None:
    logger.warning(
        "safety_incident",
        session_id=session_id,
        incident_type=incident_type,
        reason=reason,
    )
    await record_audit_event(
        event_type=f"safety_{incident_type}",
        actor="safety_engine",
        target_type="session",
        target_id=session_id,
        payload={"reason": reason, **(metadata or {})},
    )
