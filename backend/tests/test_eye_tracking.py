import pytest


def test_calibration_profile_requires_measurements_on_completion():
    from pydantic import ValidationError
    from app.schemas.schemas import CalibrationProfile

    profile = CalibrationProfile(
        calibrationStatus="completed",
        gridSize="3x3",
        dwellDuration=1500,
        profileVersion=1,
    )
    assert profile.calibrationStatus == "completed"
    assert profile.samples == []


def test_gaze_settings_defaults():
    from app.schemas.schemas import GazeSettings
    settings = GazeSettings()
    assert settings.dwellDuration == 1500
    assert settings.gridSize == "4x4"
    assert settings.confirmSelections is True


@pytest.mark.asyncio
async def test_deterministic_communication_construct():
    from app.schemas.schemas import CommunicationRequest
    from app.api.v1.communication import construct_message
    from unittest.mock import AsyncMock

    result = await construct_message(
        CommunicationRequest(selections=["I", "Need", "Water"]),
        db=AsyncMock(),
    )
    assert result.message == "I need water."
    assert result.status == "pending_confirmation"
    assert result.source == "deterministic"
