"""
v1 API router — mounts all sub-routers.
"""
from __future__ import annotations

from fastapi import APIRouter

from app.api.v1 import adaptability, alerts, communication, eye_tracking, feedback, health, preferences, recognition, sessions, translation, verification

v1_router = APIRouter(prefix="/api/v1")

v1_router.include_router(health.router)
v1_router.include_router(alerts.router)
v1_router.include_router(adaptability.router)
v1_router.include_router(sessions.router)
v1_router.include_router(recognition.router)
v1_router.include_router(translation.router)
v1_router.include_router(preferences.router)
v1_router.include_router(verification.router)
v1_router.include_router(feedback.router)
v1_router.include_router(eye_tracking.router)
v1_router.include_router(communication.router)
