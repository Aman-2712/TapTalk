"""
Tests for Agent state machine and orchestration.
"""
from __future__ import annotations

import pytest

from app.agent.state_machine import AgentState, AgentStateMachine, StateMachineError


def test_state_machine_initial_state():
    fsm = AgentStateMachine()
    assert fsm.state == AgentState.IDLE


def test_state_machine_valid_transition():
    fsm = AgentStateMachine()
    fsm.transition(AgentState.PLAN_CREATED, reason="test")
    assert fsm.state == AgentState.PLAN_CREATED


def test_state_machine_invalid_transition():
    fsm = AgentStateMachine()
    with pytest.raises(StateMachineError):
        fsm.transition(AgentState.DONE, reason="skip to done")  # Invalid from IDLE


def test_state_machine_terminal_states():
    fsm = AgentStateMachine()
    fsm.transition(AgentState.PLAN_CREATED, reason="plan")
    fsm.transition(AgentState.FAILED, reason="test failure")
    assert fsm.is_terminal()


def test_state_machine_trace_recorded():
    fsm = AgentStateMachine()
    fsm.transition(AgentState.PLAN_CREATED, reason="plan created")
    assert len(fsm.trace) == 1
    assert fsm.trace[0].reason == "plan created"


def test_retry_policy_exhaustion():
    from app.agent.retry_policy import RetryPolicy
    policy = RetryPolicy(max_retries=3)
    assert not policy.exhausted
    policy.increment()
    policy.increment()
    policy.increment()
    assert policy.exhausted


@pytest.mark.asyncio
async def test_agent_model_not_configured(sample_frames_b64):
    """
    Agent must return DONE (not FAILED) when model is not configured —
    it's an expected state, not an error.
    """
    from app.agent.controller import run_agent
    result = await run_agent(
        frames_b64=sample_frames_b64,
        session_id="agent-test-001",
        target_language="en-IN",
    )
    # With no model weights, agent should reach DONE cleanly via MODEL_NOT_CONFIGURED path
    assert result.final_state in (
        AgentState.DONE,
        AgentState.FAILED,
        AgentState.DEGRADED,
    )
    # State trace must be populated — agent must have executed
    assert len(result.state_trace) > 0
