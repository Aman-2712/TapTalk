"""
pytest fixtures shared across all tests.
Mock providers are clearly identified as test fixtures — they never represent
real ISL recognition accuracy.
"""
from __future__ import annotations

import base64
import os

import numpy as np
import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport

# Point to test environment
os.environ.setdefault("APP_ENV", "test")
os.environ.setdefault("DATABASE_URL", "sqlite+aiosqlite:///:memory:")
os.environ.setdefault("DATABASE_URL_SYNC", "sqlite:///:memory:")
os.environ.setdefault("REDIS_URL", "redis://localhost:6379/15")
os.environ.setdefault("APP_API_KEY", "test-api-key")
os.environ.setdefault("AI_COST_POLICY", "free_only")
# Leave AI provider keys empty — tests use mock providers only
os.environ.setdefault("GEMINI_API_KEY", "")
os.environ.setdefault("GROQ_API_KEY", "")
os.environ.setdefault("ISL_STATIC_MODEL_PATH", "")


@pytest.fixture
def blank_frame_b64() -> str:
    """A valid 100×100 black JPEG frame encoded as base64 — test fixture only."""
    import cv2
    frame = np.zeros((100, 100, 3), dtype=np.uint8)
    # Add white region to pass brightness check
    frame[20:80, 20:80] = 200
    _, buf = cv2.imencode(".jpg", frame)
    return base64.b64encode(buf.tobytes()).decode()


@pytest.fixture
def sample_frames_b64(blank_frame_b64) -> list[str]:
    """15 identical frames — enough to pass min-frame validation."""
    return [blank_frame_b64] * 15


@pytest_asyncio.fixture
async def async_client():
    from app.main import create_app
    app = create_app()
    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://testserver",
        headers={"X-API-Key": "test-api-key"},
    ) as client:
        yield client
