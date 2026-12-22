"""
PUT /api/v1/preferences/locality
GET /api/v1/preferences
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.schemas.schemas import LocalityUpdate, PreferencesResponse, PreferencesUpdate

router = APIRouter(prefix="/preferences", tags=["preferences"])


@router.get("", response_model=PreferencesResponse)
async def get_preferences(user_id: str | None = None, db: AsyncSession = Depends(get_db)):
    """Return preferences for a user, or defaults for anonymous."""
    if not user_id:
        return PreferencesResponse(
            preferred_language="en-IN",
            locality_consent=False,
            aac_grid_size="4x4",
            high_contrast=False,
            speech_rate=1.0,
            speech_pitch=1.0,
            speech_volume=1.0,
        )
    from sqlalchemy import select
    from app.models.orm import UserPreferences
    result = await db.execute(
        select(UserPreferences).where(UserPreferences.user_id == user_id)
    )
    prefs = result.scalar_one_or_none()
    if not prefs:
        raise HTTPException(status_code=404, detail="User preferences not found")
    return PreferencesResponse.model_validate(prefs)


@router.put("/locality", status_code=204)
async def update_locality(
    body: LocalityUpdate,
    user_id: str | None = None,
    db: AsyncSession = Depends(get_db),
):
    """
    Update locality profile. Locality consent must be explicitly provided.
    Locality is never used to override language preference.
    """
    if not body.consent_given:
        raise HTTPException(
            status_code=400,
            detail="locality_consent must be true to store locality information.",
        )
    # Persist to locality_profiles table if user_id provided
    if user_id:
        import uuid
        from app.models.orm import LocalityProfile
        profile = LocalityProfile(
            id=str(uuid.uuid4()),
            user_id=user_id,
            state=body.state,
            district=body.district,
            language_hint=body.language_hint,
            consent_given=body.consent_given,
        )
        db.add(profile)
        await db.commit()
