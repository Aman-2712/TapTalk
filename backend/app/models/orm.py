"""SQLAlchemy ORM surfaces for adaptive resources and preferences."""
from __future__ import annotations

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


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
    extra: Mapped[dict] = mapped_column(JSONB, default=dict)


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
    metadata_: Mapped[dict] = mapped_column("metadata", JSONB, default=dict)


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
    payload: Mapped[dict] = mapped_column(JSONB, default=dict)
    ip_address: Mapped[str | None] = mapped_column(String(45), nullable=True)
