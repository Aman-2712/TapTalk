"""
TapTalk AI Agent state machine.
Transitions are explicit and audited. The LLM cannot modify state directly.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime
from enum import Enum
from typing import Any


class AgentState(str, Enum):
    IDLE                  = "IDLE"
    PLAN_CREATED          = "PLAN_CREATED"
    ES01_DISPATCHED       = "ES01_DISPATCHED"
    ES01_COMPLETE         = "ES01_COMPLETE"
    ES02_DISPATCHED       = "ES02_DISPATCHED"
    ES02_COMPLETE         = "ES02_COMPLETE"
    SAFETY_CHECK          = "SAFETY_CHECK"
    AWAITING_CONFIRMATION = "AWAITING_CONFIRMATION"
    RESULT_APPROVED       = "RESULT_APPROVED"
    RECOVERY_ACTIVE       = "RECOVERY_ACTIVE"
    FALLBACK              = "FALLBACK"
    DEGRADED              = "DEGRADED"
    DONE                  = "DONE"
    FAILED                = "FAILED"


# Valid transitions
TRANSITIONS: dict[AgentState, set[AgentState]] = {
    AgentState.IDLE:                  {AgentState.PLAN_CREATED, AgentState.FAILED},
    AgentState.PLAN_CREATED:          {AgentState.ES01_DISPATCHED, AgentState.FAILED},
    AgentState.ES01_DISPATCHED:       {AgentState.ES01_COMPLETE, AgentState.RECOVERY_ACTIVE, AgentState.FAILED},
    AgentState.ES01_COMPLETE:         {AgentState.ES02_DISPATCHED, AgentState.AWAITING_CONFIRMATION, AgentState.RECOVERY_ACTIVE, AgentState.DONE, AgentState.FAILED, AgentState.DEGRADED},
    AgentState.ES02_DISPATCHED:       {AgentState.ES02_COMPLETE, AgentState.RECOVERY_ACTIVE, AgentState.FAILED},
    AgentState.ES02_COMPLETE:         {AgentState.SAFETY_CHECK, AgentState.FAILED},
    AgentState.SAFETY_CHECK:          {AgentState.RESULT_APPROVED, AgentState.AWAITING_CONFIRMATION, AgentState.RECOVERY_ACTIVE, AgentState.FAILED},
    AgentState.AWAITING_CONFIRMATION: {AgentState.ES01_DISPATCHED, AgentState.DONE, AgentState.DEGRADED},
    AgentState.RESULT_APPROVED:       {AgentState.DONE},
    AgentState.RECOVERY_ACTIVE:       {AgentState.ES01_DISPATCHED, AgentState.ES02_DISPATCHED, AgentState.FALLBACK, AgentState.FAILED},
    AgentState.FALLBACK:              {AgentState.DONE, AgentState.DEGRADED},
    AgentState.DEGRADED:              {AgentState.DONE},
    AgentState.DONE:                  set(),
    AgentState.FAILED:                set(),
}


@dataclass
class StateTransition:
    from_state: AgentState
    to_state: AgentState
    reason: str
    timestamp: datetime = field(default_factory=datetime.utcnow)
    metadata: dict[str, Any] = field(default_factory=dict)


class StateMachineError(Exception):
    pass


class AgentStateMachine:
    def __init__(self) -> None:
        self._state = AgentState.IDLE
        self._trace: list[StateTransition] = []

    @property
    def state(self) -> AgentState:
        return self._state

    @property
    def trace(self) -> list[StateTransition]:
        return list(self._trace)

    def transition(self, to_state: AgentState, reason: str, metadata: dict | None = None) -> None:
        allowed = TRANSITIONS.get(self._state, set())
        if to_state not in allowed:
            raise StateMachineError(
                f"Invalid transition: {self._state} → {to_state}. "
                f"Allowed: {[s.value for s in allowed]}"
            )
        transition = StateTransition(
            from_state=self._state,
            to_state=to_state,
            reason=reason,
            metadata=metadata or {},
        )
        self._trace.append(transition)
        self._state = to_state

    def is_terminal(self) -> bool:
        return self._state in (AgentState.DONE, AgentState.FAILED, AgentState.DEGRADED)

    def trace_as_dicts(self) -> list[dict]:
        return [
            {
                "from": t.from_state.value,
                "to": t.to_state.value,
                "reason": t.reason,
                "timestamp": t.timestamp.isoformat(),
                "metadata": t.metadata,
            }
            for t in self._trace
        ]
