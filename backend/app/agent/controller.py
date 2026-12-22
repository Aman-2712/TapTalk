"""
TapTalk AI Agent controller.
Central orchestration entry point.

Architecture:
- The agent uses a state machine to manage execution.
- It calls ES-01 and ES-02 through typed dispatchers.
- The LLM is used only for semantic reasoning within ES-02's translation step.
- The safety engine independently verifies results before DONE is reached.
- The agent never bypasses verification or adjusts confidence thresholds.
"""
from __future__ import annotations

import time
import uuid

from app.agent.audit_integration import audit_transition
from app.agent.es01_dispatcher import dispatch_es01
from app.agent.es02_dispatcher import dispatch_es02
from app.agent.retry_policy import RetryPolicy
from app.agent.session_context import AgentSessionContext
from app.agent.state_machine import AgentState, AgentStateMachine
from app.agent.timeout_handler import run_with_timeout
from app.core.config import get_settings
from app.core.logging_config import get_logger
from app.safety.engine import run_safety_verification
from app.schemas.schemas import (
    RecognitionResult,
    RecognitionStatus,
    TranslationResult,
    TranslationStatus,
)

logger = get_logger(__name__)


class AgentExecutionResult:
    def __init__(self, context: AgentSessionContext, fsm: AgentStateMachine, duration_ms: int):
        self.context = context
        self.final_state = fsm.state
        self.state_trace = fsm.trace_as_dicts()
        self.duration_ms = duration_ms
        self.recognition_result = context.recognition_result
        self.translation_result = context.translation_result


async def run_agent(
    frames_b64: list[str],
    session_id: str,
    target_language: str = "en-IN",
    locality_state: str | None = None,
    locality_consent: bool = False,
    recognition_result: RecognitionResult | None = None,
) -> AgentExecutionResult:
    """
    Full agent execution: recognition → translation → safety verification.
    Returns the execution result regardless of terminal state.
    """
    t0 = time.monotonic()
    settings = get_settings()
    fsm = AgentStateMachine()
    context = AgentSessionContext(
        session_id=session_id,
        target_language=target_language,
        locality_state=locality_state,
        locality_consent=locality_consent,
    )
    context.recognition_result = recognition_result
    retry = RetryPolicy(max_retries=settings.ai_max_retries)

    # ── PLAN ──────────────────────────────────────────────────────────────────
    fsm.transition(AgentState.PLAN_CREATED, reason="Agent initialised execution plan")
    await audit_transition(session_id, fsm.trace[-1])

    # ── ES-01: Recognition ────────────────────────────────────────────────────
    while not fsm.is_terminal():
        if fsm.state in (AgentState.PLAN_CREATED, AgentState.RECOVERY_ACTIVE):
            if context.recognition_result is not None:
                fsm.transition(
                    AgentState.ES01_COMPLETE,
                    reason="Using recognition result supplied by the API/session",
                )
                await audit_transition(session_id, fsm.trace[-1])
                continue
            fsm.transition(AgentState.ES01_DISPATCHED, reason="Dispatching recognition pipeline")
            await audit_transition(session_id, fsm.trace[-1])

            rec_result = await run_with_timeout(
                dispatch_es01(frames_b64, session_id),
                step_name="es01",
            )

            if rec_result is None:
                # Timeout
                if retry.exhausted:
                    fsm.transition(AgentState.FAILED, reason="ES-01 timed out, retries exhausted")
                    break
                retry.increment()
                fsm.transition(AgentState.RECOVERY_ACTIVE, reason="ES-01 timeout, retrying")
                continue

            context.recognition_result = rec_result
            fsm.transition(AgentState.ES01_COMPLETE, reason=f"Recognition: {rec_result.status.value}")
            await audit_transition(session_id, fsm.trace[-1])

        # ── Evaluate recognition ────────────────────────────────────────────
        if fsm.state == AgentState.ES01_COMPLETE:
            rec = context.recognition_result
            assert rec is not None

            if rec.status == RecognitionStatus.MODEL_NOT_CONFIGURED:
                # Honest terminal — no model available
                fsm.transition(AgentState.DONE, reason="MODEL_NOT_CONFIGURED — recognition unavailable")
                break

            if rec.status == RecognitionStatus.LOW_CONFIDENCE:
                if retry.exhausted:
                    fsm.transition(
                        AgentState.AWAITING_CONFIRMATION,
                        reason=f"Low confidence ({rec.confidence:.2f}) after {retry.count} retries",
                    )
                else:
                    retry.increment()
                    fsm.transition(AgentState.RECOVERY_ACTIVE, reason="Low confidence, retrying recognition")
                continue

            if rec.status not in (RecognitionStatus.SUCCESS,):
                fsm.transition(AgentState.FAILED, reason=f"Recognition failed: {rec.status.value}")
                break

            # Confidence sufficient — dispatch ES-02
            fsm.transition(AgentState.ES02_DISPATCHED, reason="Recognition successful, dispatching translation")
            await audit_transition(session_id, fsm.trace[-1])

        # ── ES-02: Translation ──────────────────────────────────────────────
        if fsm.state == AgentState.ES02_DISPATCHED:
            rec = context.recognition_result
            assert rec is not None

            trans_result = await run_with_timeout(
                dispatch_es02(
                    recognition_result=rec,
                    target_language=context.target_language,
                    session_id=session_id,
                    locality_state=context.locality_state,
                    locality_consent=context.locality_consent,
                ),
                step_name="es02",
            )

            if trans_result is None:
                if retry.exhausted:
                    fsm.transition(AgentState.FAILED, reason="ES-02 timed out, retries exhausted")
                    break
                retry.increment()
                fsm.transition(AgentState.RECOVERY_ACTIVE, reason="ES-02 timeout, retrying")
                continue

            context.translation_result = trans_result
            fsm.transition(AgentState.ES02_COMPLETE, reason=f"Translation: {trans_result.status.value}")
            await audit_transition(session_id, fsm.trace[-1])

        # ── Safety verification ─────────────────────────────────────────────
        if fsm.state == AgentState.ES02_COMPLETE:
            fsm.transition(AgentState.SAFETY_CHECK, reason="Submitting to independent safety engine")
            await audit_transition(session_id, fsm.trace[-1])

            trans = context.translation_result
            assert trans is not None

            if trans.status not in (TranslationStatus.SUCCESS,):
                fsm.transition(
                    AgentState.RECOVERY_ACTIVE,
                    reason=f"Translation status not SUCCESS: {trans.status.value}",
                )
                retry.increment()
                continue

            verification = await run_safety_verification(
                recognition_result=context.recognition_result,
                translation_result=trans,
            )

            if verification.verdict.value == "APPROVED":
                # Mark translation as verified
                context.translation_result = TranslationResult(
                    **{**trans.model_dump(), "is_verified": True, "verified_text": trans.raw_text}
                )
                fsm.transition(AgentState.RESULT_APPROVED, reason="Safety engine approved result")
            elif verification.verdict.value == "NEEDS_CONFIRMATION":
                context.confirmation_pending = True
                fsm.transition(AgentState.AWAITING_CONFIRMATION, reason=verification.rejection_reason or "Needs user confirmation")
            else:
                # REJECTED
                if retry.exhausted:
                    fsm.transition(AgentState.DEGRADED, reason=f"Safety engine rejected: {verification.rejection_reason}")
                    break
                retry.increment()
                fsm.transition(AgentState.RECOVERY_ACTIVE, reason=f"Safety rejected, retrying: {verification.rejection_reason}")
            continue

        if fsm.state == AgentState.RESULT_APPROVED:
            fsm.transition(AgentState.DONE, reason="Result approved and delivered")
            break

        if fsm.state in (AgentState.AWAITING_CONFIRMATION, AgentState.DEGRADED):
            # Expose uncertainty to caller — do not deliver silently
            break

        break  # Unexpected state — exit loop

    duration_ms = int((time.monotonic() - t0) * 1000)
    logger.info(
        "agent_execution_complete",
        session_id=session_id,
        final_state=fsm.state.value,
        duration_ms=duration_ms,
        retry_count=retry.count,
    )

    return AgentExecutionResult(context=context, fsm=fsm, duration_ms=duration_ms)
