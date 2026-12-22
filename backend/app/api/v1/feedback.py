"""
POST /api/v1/feedback
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.infrastructure.feedback_store import save_feedback
from app.schemas.schemas import FeedbackSubmit

router = APIRouter(prefix="/feedback", tags=["feedback"])


@router.post("", status_code=201)
async def submit_feedback(
    body: FeedbackSubmit,
    user_id: str | None = None,
    db: AsyncSession = Depends(get_db),
):
    try:
        record = await save_feedback(db=db, feedback=body, user_id=user_id)
        return {"feedback_id": record.id, "status": "recorded"}
    except Exception as exc:
        await db.rollback()
        raise HTTPException(status_code=500, detail=f"Feedback persistence unavailable: {exc}") from exc
