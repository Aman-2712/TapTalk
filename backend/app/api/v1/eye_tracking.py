"""Eye tracking profiles and gaze settings API."""
from __future__ import annotations

import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.orm import CalibrationProfile as CalibrationProfileRecord
from app.models.orm import GazeSettings as GazeSettingsRecord
from app.schemas.schemas import CalibrationProfile, GazeSettings

router = APIRouter(prefix="/eye", tags=["eye-tracking"])


@router.get("/calibration", response_model=CalibrationProfile)
async def get_calibration(user_id: str | None = None, db: AsyncSession = Depends(get_db)):
    if user_id:
        result = await db.execute(
            select(CalibrationProfileRecord).where(CalibrationProfileRecord.user_id == user_id)
        )
        record = result.scalar_one_or_none()
        if record:
            return CalibrationProfile(
                calibrationStatus=record.calibration_status,
                gridSize=record.grid_size,
                dwellDuration=record.dwell_duration,
                trackingMode=record.tracking_mode,
                profileVersion=record.profile_version,
                completedAt=record.completed_at.isoformat() if record.completed_at else None,
                samples=record.measurements,
                validationScore=record.validation_score,
                confirmSelections=record.confirm_selections,
            )
    return CalibrationProfile(calibrationStatus="not_started")


@router.put("/calibration", response_model=CalibrationProfile)
async def save_calibration(
    body: CalibrationProfile,
    user_id: str | None = None,
    db: AsyncSession = Depends(get_db),
):
    if not body.samples and body.calibrationStatus == "completed":
        raise HTTPException(status_code=400, detail="Calibration completion requires validation measurements.")

    record_id = str(uuid.uuid4())
    if user_id:
        result = await db.execute(
            select(CalibrationProfileRecord).where(CalibrationProfileRecord.user_id == user_id)
        )
        record = result.scalar_one_or_none()
    else:
        record = None

    if record is None:
        record = CalibrationProfileRecord(
            id=record_id,
            user_id=user_id,
            calibration_status=body.calibrationStatus,
            grid_size=body.gridSize,
            dwell_duration=body.dwellDuration,
            tracking_mode=body.trackingMode,
            profile_version=body.profileVersion,
            completed_at=datetime.fromisoformat(body.completedAt) if body.completedAt else None,
            validation_score=body.validationScore,
            confirm_selections=body.confirmSelections,
            measurements=[sample.model_dump(by_alias=True) for sample in body.samples],
        )
        db.add(record)
    else:
        record.calibration_status = body.calibrationStatus
        record.grid_size = body.gridSize
        record.dwell_duration = body.dwellDuration
        record.tracking_mode = body.trackingMode
        record.profile_version = body.profileVersion
        record.completed_at = datetime.fromisoformat(body.completedAt) if body.completedAt else None
        record.validation_score = body.validationScore
        record.confirm_selections = body.confirmSelections
        record.measurements = [sample.model_dump(by_alias=True) for sample in body.samples]

    await db.commit()
    return body


@router.get("/settings", response_model=GazeSettings)
async def get_gaze_settings(user_id: str | None = None, db: AsyncSession = Depends(get_db)):
    if user_id:
        result = await db.execute(select(GazeSettingsRecord).where(GazeSettingsRecord.user_id == user_id))
        record = result.scalar_one_or_none()
        if record:
            return GazeSettings(
                dwellDuration=record.dwell_duration,
                gridSize=record.grid_size,
                confirmSelections=record.confirm_selections,
                selectionCooldownMs=record.selection_cooldown_ms,
                stabilityThreshold=record.stability_threshold,
            )
    return GazeSettings()


@router.put("/settings", response_model=GazeSettings)
async def save_gaze_settings(
    body: GazeSettings,
    user_id: str | None = None,
    db: AsyncSession = Depends(get_db),
):
    record = None
    if user_id:
        result = await db.execute(select(GazeSettingsRecord).where(GazeSettingsRecord.user_id == user_id))
        record = result.scalar_one_or_none()
    if record is None:
        record = GazeSettingsRecord(
            id=str(uuid.uuid4()),
            user_id=user_id,
            dwell_duration=body.dwellDuration,
            grid_size=body.gridSize,
            confirm_selections=body.confirmSelections,
            selection_cooldown_ms=body.selectionCooldownMs,
            stability_threshold=body.stabilityThreshold,
        )
        db.add(record)
    else:
        record.dwell_duration = body.dwellDuration
        record.grid_size = body.gridSize
        record.confirm_selections = body.confirmSelections
        record.selection_cooldown_ms = body.selectionCooldownMs
        record.stability_threshold = body.stabilityThreshold
    await db.commit()
    return body
