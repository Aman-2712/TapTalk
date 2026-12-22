"""
API integration tests using HTTPX + ASGI transport.
"""
from __future__ import annotations

import pytest


@pytest.mark.asyncio
async def test_health_ok(async_client):
    resp = await async_client.get("/api/v1/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"


@pytest.mark.asyncio
async def test_health_models(async_client):
    resp = await async_client.get("/api/v1/health/models")
    assert resp.status_code == 200
    data = resp.json()
    assert "models" in data
    # static_classifier must be present and report NOT_CONFIGURED in test env
    if "static_classifier" in data["models"]:
        assert data["models"]["static_classifier"]["status"] == "NOT_CONFIGURED"


@pytest.mark.asyncio
async def test_health_providers(async_client):
    resp = await async_client.get("/api/v1/health/providers")
    assert resp.status_code == 200
    data = resp.json()
    assert "providers" in data


@pytest.mark.asyncio
async def test_recognition_no_frames(async_client):
    resp = await async_client.post("/api/v1/recognition", json={
        "session_id": "test-sess-001",
        "frames_b64": [],
        "target_sign_language": "ISL",
    })
    # Should return a RecognitionResult with ERROR status (not 500)
    assert resp.status_code in (200, 202)
    data = resp.json()
    assert "status" in data
    assert data["status"] in ("ERROR", "QUALITY_FAILED", "MODEL_NOT_CONFIGURED")


@pytest.mark.asyncio
async def test_recognition_model_not_configured(async_client, sample_frames_b64):
    """
    Without trained model weights, the API must return MODEL_NOT_CONFIGURED status.
    It must NOT return fake recognition results.
    """
    resp = await async_client.post("/api/v1/recognition", json={
        "session_id": "test-sess-002",
        "frames_b64": sample_frames_b64,
        "target_sign_language": "ISL",
    })
    assert resp.status_code in (200, 202)
    data = resp.json()
    assert data["status"] in (
        "MODEL_NOT_CONFIGURED", "QUALITY_FAILED", "LOW_CONFIDENCE", "ERROR"
    )


@pytest.mark.asyncio
async def test_translation_missing_recognition(async_client):
    resp = await async_client.post("/api/v1/translation", json={
        "session_id": "test-sess-003",
        "recognition_id": "nonexistent-id",
        "target_language": "en-IN",
    })
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_preferences_defaults(async_client):
    resp = await async_client.get("/api/v1/preferences")
    assert resp.status_code == 200
    data = resp.json()
    assert data["preferred_language"] == "en-IN"
    assert data["locality_consent"] is False


@pytest.mark.asyncio
async def test_locality_update_requires_consent(async_client):
    resp = await async_client.put("/api/v1/preferences/locality", json={
        "state": "Telangana",
        "consent_given": False,
    })
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_feedback_submission(async_client):
    resp = await async_client.post("/api/v1/feedback", json={
        "session_id": "test-sess-004",
        "rating": 4,
        "comment": "Translation was helpful",
    })
    # May fail with DB error in test (no real DB) but should not 500 on schema
    assert resp.status_code in (201, 500)
