"""SQLAlchemy ORM surfaces for adaptive resources and preferences."""
from __future__ import annotations

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base

JSONType = JSON().with_variant(JSONB(), "postgresql")


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    display_name: Mapped[str] = mapped_column(String(255), default="Anonymous")


class UserPreferences(Base):
    __tablename__ = "user_preferences"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"), unique=True)
    preferred_language: Mapped[str] = mapped_column(String(20), default="en-IN")
    locality_consent: Mapped[bool] = mapped_column(Boolean, default=False)
    aac_grid_size: Mapped[str] = mapped_column(String(10), default="4x4")
    high_contrast: Mapped[bool] = mapped_column(Boolean, default=False)
    speech_rate: Mapped[float] = mapped_column(Float, default=1.0)
    speech_pitch: Mapped[float] = mapped_column(Float, default=1.0)
    speech_volume: Mapped[float] = mapped_column(Float, default=1.0)
    extra: Mapped[dict] = mapped_column(JSONType, default=dict)


class LocalityProfile(Base):
    __tablename__ = "locality_profiles"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    user_id: Mapped[str] = mapped_column(String(36), ForeignKey("users.id"))
    country: Mapped[str | None] = mapped_column(String(100), nullable=True)
    state: Mapped[str | None] = mapped_column(String(100), nullable=True)
    district: Mapped[str | None] = mapped_column(String(100), nullable=True)
    region: Mapped[str | None] = mapped_column(String(100), nullable=True)
    language_hint: Mapped[str | None] = mapped_column(String(20), nullable=True)
    regional_variant: Mapped[str | None] = mapped_column(String(20), nullable=True)
    consent_given: Mapped[bool] = mapped_column(Boolean, default=False)


class TranslationSession(Base):
    __tablename__ = "translation_sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    user_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)
    target_language: Mapped[str] = mapped_column(String(20), default="en-IN")
    status: Mapped[str] = mapped_column(String(50), default="active")
    started_at: Mapped[object | None] = mapped_column(DateTime(), nullable=True)
    ended_at: Mapped[object | None] = mapped_column(DateTime(), nullable=True)
    metadata_: Mapped[dict] = mapped_column("metadata", JSONType, default=dict)


class FeedbackRecord(Base):
    __tablename__ = "feedback_records"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    user_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)
    session_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("translation_sessions.id"), nullable=True)
    translation_record_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    rating: Mapped[int | None] = mapped_column(Integer, nullable=True)
    correct_translation: Mapped[str | None] = mapped_column(Text, nullable=True)
    comment: Mapped[str | None] = mapped_column(Text, nullable=True)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    event_type: Mapped[str] = mapped_column(String(100))
    actor: Mapped[str | None] = mapped_column(String(255), nullable=True)
    target_type: Mapped[str | None] = mapped_column(String(100), nullable=True)
    target_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    payload: Mapped[dict] = mapped_column(JSONType, default=dict)
    ip_address: Mapped[str | None] = mapped_column(String(45), nullable=True)


class CalibrationProfile(Base):
    __tablename__ = "calibration_profiles"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    user_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)
    calibration_status: Mapped[str] = mapped_column(String(30), default="not_started")
    grid_size: Mapped[str] = mapped_column(String(10), default="4x4")
    dwell_duration: Mapped[int] = mapped_column(Integer, default=1500)
    tracking_mode: Mapped[str] = mapped_column(String(30), default="face")
    profile_version: Mapped[int] = mapped_column(Integer, default=1)
    completed_at: Mapped[object | None] = mapped_column(DateTime(), nullable=True)
    validation_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    confirm_selections: Mapped[bool] = mapped_column(Boolean, default=True)
    measurements: Mapped[list] = mapped_column(JSONType, default=list)


class GazeSettings(Base):
    __tablename__ = "gaze_settings"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    user_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)
    dwell_duration: Mapped[int] = mapped_column(Integer, default=1500)
    grid_size: Mapped[str] = mapped_column(String(10), default="4x4")
    confirm_selections: Mapped[bool] = mapped_column(Boolean, default=True)
    selection_cooldown_ms: Mapped[int] = mapped_column(Integer, default=900)
    stability_threshold: Mapped[float] = mapped_column(Float, default=0.055)


class CommunicationVocabulary(Base):
    __tablename__ = "communication_vocabulary"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    language_code: Mapped[str] = mapped_column(String(20))
    category: Mapped[str] = mapped_column(String(50))
    label: Mapped[str] = mapped_column(String(255))
    words: Mapped[list] = mapped_column(JSONType, default=list)
    is_emergency: Mapped[bool] = mapped_column(Boolean, default=False)
    is_custom: Mapped[bool] = mapped_column(Boolean, default=False)
    owner_user_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)
    usage_count: Mapped[int] = mapped_column(Integer, default=0)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)


class SavedCommunicationPhrase(Base):
    __tablename__ = "saved_communication_phrases"

    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    user_id: Mapped[str | None] = mapped_column(String(36), ForeignKey("users.id"), nullable=True)
    language_code: Mapped[str] = mapped_column(String(20))
    text: Mapped[str] = mapped_column(Text)
    usage_count: Mapped[int] = mapped_column(Integer, default=0)


class UserAdaptabilityProfile(Base):
    """Per-user adaptive BLINK & AAC settings stored individually in MySQL/SQLite."""
    __tablename__ = "user_adaptability_profiles"

    user_id: Mapped[str] = mapped_column(String(120), primary_key=True)
    display_name: Mapped[str] = mapped_column(String(255), default="User")
    preferred_language: Mapped[str] = mapped_column(String(20), default="en")
    blink_mode: Mapped[str] = mapped_column(String(32), default="binocular")
    confirm_mode: Mapped[str] = mapped_column(String(20), default="blink")
    dwell_ms: Mapped[int] = mapped_column(Integer, default=900)
    repeat_seconds: Mapped[int] = mapped_column(Integer, default=5)
    baseline_head: Mapped[dict] = mapped_column(JSONType, default=dict)
    calibration_poly: Mapped[dict] = mapped_column(JSONType, default=dict)
    need_importance: Mapped[dict] = mapped_column(JSONType, default=dict)
    custom_needs: Mapped[list] = mapped_column(JSONType, default=list)


class UserEmergencyContact(Base):
    """Per-user emergency contacts (up to 6) stored in MySQL/SQLite."""
    __tablename__ = "user_emergency_contacts"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[str] = mapped_column(String(120), index=True)
    name: Mapped[str] = mapped_column(String(120))
    relation: Mapped[str] = mapped_column(String(80), default="Caregiver")
    phone: Mapped[str] = mapped_column(String(32))
    order_index: Mapped[int] = mapped_column(Integer, default=1)
