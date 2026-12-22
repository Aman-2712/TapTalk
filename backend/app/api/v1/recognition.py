"""
POST /api/v1/recognition
GET  /api/v1/recognition/{id}
"""
from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.agent.controller import run_agent
from app.core.database import get_db
from app.schemas.schemas import RecognitionRequest, RecognitionResult, RecognitionStatus

router = APIRouter(prefix="/recognition", tags=["recognition"])

# In-process cache of recent results (replace with Redis in production)
_result_cache: dict[str, RecognitionResult] = {}


@router.post("", response_model=RecognitionResult, status_code=202)
async def submit_recognition(
    body: RecognitionRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Submit frames for sign recognition.
    Runs ES-01 only (no translation). Use /api/v1/translation to translate.
    """
    from app.expert_system_01.pipeline import run_recognition_pipeline
    result = await run_recognition_pipeline(
        frames_b64=body.frames_b64,
        session_id=body.session_id,
        sign_language=body.target_sign_language,
    )
    # Cache result by its recognition_id
    _result_cache[result.recognition_id] = result
    return result


@router.get("/{recognition_id}", response_model=RecognitionResult)
async def get_recognition_result(recognition_id: str):
    result = _result_cache.get(recognition_id)
    if not result:
        raise HTTPException(status_code=404, detail="Recognition result not found")
    return result
