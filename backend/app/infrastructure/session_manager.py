"""
Session manager — creates and retrieves translation sessions.
"""
from __future__ import annotations

import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.orm import TranslationSession


async def create_session(
    db: AsyncSession,
    user_id: str | None,
    target_language: str,
) -> TranslationSession:
    session = TranslationSession(
        id=str(uuid.uuid4()),
        user_id=user_id,
        target_language=target_language,
        status="active",
    )
    db.add(session)
    await db.commit()
    await db.refresh(session)
    return session


async def get_session(db: AsyncSession, session_id: str) -> TranslationSession | None:
    result = await db.execute(
        select(TranslationSession).where(TranslationSession.id == session_id)
    )
    return result.scalar_one_or_none()


async def close_session(db: AsyncSession, session_id: str) -> None:
    from datetime import datetime
    session = await get_session(db, session_id)
    if session:
        session.status = "closed"
        session.ended_at = datetime.utcnow()
        await db.commit()
