"""
POST /api/v1/sessions
"""
from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.infrastructure.session_manager import create_session
from app.schemas.schemas import SessionCreate, SessionResponse

router = APIRouter(prefix="/sessions", tags=["sessions"])


@router.post("", response_model=SessionResponse, status_code=201)
async def create_new_session(
    body: SessionCreate,
    db: AsyncSession = Depends(get_db),
):
    session = await create_session(
        db=db,
        user_id=body.user_id,
        target_language=body.target_language,
    )
    return SessionResponse(
        id=session.id,
        user_id=session.user_id,
        target_language=session.target_language,
        status=session.status,
        started_at=session.started_at,
    )
