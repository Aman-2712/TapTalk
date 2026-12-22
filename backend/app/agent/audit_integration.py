"""
Agent audit integration — records every state transition to the audit trail.
"""
from __future__ import annotations

from app.agent.state_machine import StateTransition
from app.infrastructure.audit_trail import record_audit_event


async def audit_transition(session_id: str, transition: StateTransition) -> None:
    await record_audit_event(
        event_type="agent_state_transition",
        actor="agent",
        target_type="session",
        target_id=session_id,
        payload={
            "from": transition.from_state.value,
            "to": transition.to_state.value,
            "reason": transition.reason,
            "timestamp": transition.timestamp.isoformat(),
        },
    )
