"""
POST /api/v1/translation
GET  /api/v1/translation/{id}
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.schemas.schemas import TranslationRequest, TranslationResult

router = APIRouter(prefix="/translation", tags=["translation"])

_result_cache: dict[str, TranslationResult] = {}


@router.post("", response_model=TranslationResult, status_code=202)
async def submit_translation(
    body: TranslationRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Translate a previously recognised sign sequence.
    Requires a recognition_id pointing to a successful RecognitionResult.
    Runs ES-02 + safety verification.
    """
    from app.api.v1.recognition import _result_cache as rec_cache
    recognition_result = rec_cache.get(body.recognition_id)
    if not recognition_result:
        raise HTTPException(
            status_code=404,
            detail=f"Recognition result '{body.recognition_id}' not found. Submit frames first.",
        )

    from app.agent.controller import run_agent
    execution = await run_agent(
        frames_b64=[],               # Frames already processed — pass empty list
        session_id=body.session_id,
        target_language=body.target_language,
        locality_state=body.locality_state,
        locality_consent=body.locality_consent,
        recognition_result=recognition_result,
    )

    # Use the agent's translation result, or run ES-02 directly with the cached recognition
    if execution.translation_result:
        result = execution.translation_result
    else:
        from app.expert_system_02.pipeline import run_translation_pipeline
        result = await run_translation_pipeline(
            recognition_result=recognition_result,
            target_language=body.target_language,
            session_id=body.session_id,
            locality_state=body.locality_state,
            locality_consent=body.locality_consent,
        )

    _result_cache[result.translation_id] = result
    return result


@router.get("/{translation_id}", response_model=TranslationResult)
async def get_translation_result(translation_id: str):
    result = _result_cache.get(translation_id)
    if not result:
        raise HTTPException(status_code=404, detail="Translation result not found")
    return result
