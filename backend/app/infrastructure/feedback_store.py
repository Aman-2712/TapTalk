"""
Feedback store — persists user feedback about translations.
"""
from __future__ import annotations

import uuid

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.orm import FeedbackRecord
from app.schemas.schemas import FeedbackSubmit


async def save_feedback(
    db: AsyncSession,
    feedback: FeedbackSubmit,
    user_id: str | None = None,
) -> FeedbackRecord:
    record = FeedbackRecord(
        id=str(uuid.uuid4()),
        user_id=user_id,
        session_id=feedback.session_id,
        translation_record_id=feedback.translation_record_id,
        rating=feedback.rating,
        correct_translation=feedback.correct_translation,
        comment=feedback.comment,
    )
    db.add(record)
    await db.commit()
    await db.refresh(record)
    return record
