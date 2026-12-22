"""Initial schema — all 15 TapTalk entities

Revision ID: 0001
Revises:
Create Date: 2026-12-22
"""
from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0001"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # users
    op.create_table(
        "users",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("email", sa.String(255), unique=True, nullable=True),
        sa.Column("display_name", sa.String(255), nullable=False),
        sa.Column("hashed_password", sa.String(255), nullable=True),
        sa.Column("is_active", sa.Boolean(), default=True),
        sa.Column("created_at", sa.DateTime(), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(), server_default=sa.func.now()),
    )
    op.create_index("ix_users_email", "users", ["email"])

    # user_preferences
    op.create_table(
        "user_preferences",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id"), unique=True),
        sa.Column("preferred_language", sa.String(10), default="en-IN"),
        sa.Column("locality_consent", sa.Boolean(), default=False),
        sa.Column("aac_grid_size", sa.String(10), default="4x4"),
        sa.Column("high_contrast", sa.Boolean(), default=False),
        sa.Column("speech_rate", sa.Float(), default=1.0),
        sa.Column("speech_pitch", sa.Float(), default=1.0),
        sa.Column("speech_volume", sa.Float(), default=1.0),
        sa.Column("extra", postgresql.JSONB(), default={}),
        sa.Column("updated_at", sa.DateTime(), server_default=sa.func.now()),
    )

    # locality_profiles
    op.create_table(
        "locality_profiles",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id")),
        sa.Column("state", sa.String(100), nullable=True),
        sa.Column("district", sa.String(100), nullable=True),
        sa.Column("language_hint", sa.String(10), nullable=True),
        sa.Column("consent_given", sa.Boolean(), default=False),
        sa.Column("created_at", sa.DateTime(), server_default=sa.func.now()),
    )

    # translation_sessions
    op.create_table(
        "translation_sessions",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id"), nullable=True),
        sa.Column("target_language", sa.String(10), default="en-IN"),
        sa.Column("status", sa.String(50), default="active"),
        sa.Column("started_at", sa.DateTime(), server_default=sa.func.now()),
        sa.Column("ended_at", sa.DateTime(), nullable=True),
        sa.Column("metadata", postgresql.JSONB(), default={}),
    )
    op.create_index("ix_translation_sessions_user_id", "translation_sessions", ["user_id"])
    op.create_index("ix_translation_sessions_started_at", "translation_sessions", ["started_at"])

    # recognition_records
    op.create_table(
        "recognition_records",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("session_id", sa.String(36), sa.ForeignKey("translation_sessions.id")),
        sa.Column("status", sa.String(50)),
        sa.Column("frame_count", sa.Integer(), default=0),
        sa.Column("quality_score", sa.Float(), nullable=True),
        sa.Column("raw_candidates", postgresql.JSONB(), default=[]),
        sa.Column("best_match", postgresql.JSONB(), nullable=True),
        sa.Column("confidence", sa.Float(), default=0.0),
        sa.Column("sign_sequence", postgresql.JSONB(), default=[]),
        sa.Column("model_version", sa.String(100), nullable=True),
        sa.Column("created_at", sa.DateTime(), server_default=sa.func.now()),
    )
    op.create_index("ix_recognition_records_session_id", "recognition_records", ["session_id"])

    # sign_sequences
    op.create_table(
        "sign_sequences",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("recognition_record_id", sa.String(36), sa.ForeignKey("recognition_records.id")),
        sa.Column("sequence_index", sa.Integer()),
        sa.Column("sign_id", sa.String(100), nullable=True),
        sa.Column("label", sa.String(255), nullable=True),
        sa.Column("confidence", sa.Float()),
        sa.Column("landmark_data", postgresql.JSONB(), default={}),
        sa.Column("created_at", sa.DateTime(), server_default=sa.func.now()),
    )

    # sign_vocabulary
    op.create_table(
        "sign_vocabulary",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("sign_language", sa.String(20), default="ISL"),
        sa.Column("sign_id", sa.String(100), unique=True),
        sa.Column("label_en", sa.String(255)),
        sa.Column("label_hi", sa.String(255), nullable=True),
        sa.Column("label_te", sa.String(255), nullable=True),
        sa.Column("category", sa.String(100), nullable=True),
        sa.Column("handshape_description", sa.Text(), nullable=True),
        sa.Column("is_active", sa.Boolean(), default=True),
        sa.Column("metadata", postgresql.JSONB(), default={}),
    )
    op.create_index("ix_sign_vocabulary_sign_id", "sign_vocabulary", ["sign_id"])
    op.create_index("ix_sign_vocabulary_sign_language", "sign_vocabulary", ["sign_language"])

    # translation_records
    op.create_table(
        "translation_records",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("session_id", sa.String(36), sa.ForeignKey("translation_sessions.id")),
        sa.Column("recognition_record_id", sa.String(36), sa.ForeignKey("recognition_records.id"), nullable=True),
        sa.Column("status", sa.String(50)),
        sa.Column("target_language", sa.String(10)),
        sa.Column("ilr", postgresql.JSONB(), default={}),
        sa.Column("raw_text", sa.Text(), nullable=True),
        sa.Column("verified_text", sa.Text(), nullable=True),
        sa.Column("tts_ready_text", sa.Text(), nullable=True),
        sa.Column("confidence", sa.Float(), default=0.0),
        sa.Column("provider_used", sa.String(50), nullable=True),
        sa.Column("is_verified", sa.Boolean(), default=False),
        sa.Column("created_at", sa.DateTime(), server_default=sa.func.now()),
    )
    op.create_index("ix_translation_records_session_id", "translation_records", ["session_id"])

    # regional_language_resources
    op.create_table(
        "regional_language_resources",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("language_code", sa.String(10)),
        sa.Column("state", sa.String(100), nullable=True),
        sa.Column("term", sa.String(255)),
        sa.Column("standard_equivalent", sa.String(255), nullable=True),
        sa.Column("usage_notes", sa.Text(), nullable=True),
        sa.Column("is_active", sa.Boolean(), default=True),
    )
    op.create_index("ix_regional_resources_language_state", "regional_language_resources", ["language_code", "state"])

    # model_registry
    op.create_table(
        "model_registry",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("model_type", sa.String(50)),
        sa.Column("model_name", sa.String(255)),
        sa.Column("version", sa.String(50)),
        sa.Column("sign_language", sa.String(20), default="ISL"),
        sa.Column("weights_path", sa.String(1024), nullable=True),
        sa.Column("is_configured", sa.Boolean(), default=False),
        sa.Column("is_active", sa.Boolean(), default=False),
        sa.Column("accuracy_score", sa.Float(), nullable=True),
        sa.Column("dataset_info", postgresql.JSONB(), default={}),
        sa.Column("registered_at", sa.DateTime(), server_default=sa.func.now()),
        sa.Column("evaluated_at", sa.DateTime(), nullable=True),
    )
    op.create_index("ix_model_registry_type_active", "model_registry", ["model_type", "is_active"])

    # agent_executions
    op.create_table(
        "agent_executions",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("session_id", sa.String(36), sa.ForeignKey("translation_sessions.id")),
        sa.Column("state_machine_trace", postgresql.JSONB(), default=[]),
        sa.Column("provider_used", sa.String(50), nullable=True),
        sa.Column("tool_calls", postgresql.JSONB(), default=[]),
        sa.Column("retry_count", sa.Integer(), default=0),
        sa.Column("final_state", sa.String(50), nullable=True),
        sa.Column("duration_ms", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(), server_default=sa.func.now()),
    )
    op.create_index("ix_agent_executions_session_id", "agent_executions", ["session_id"])

    # verification_records
    op.create_table(
        "verification_records",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("recognition_record_id", sa.String(36), sa.ForeignKey("recognition_records.id"), nullable=True),
        sa.Column("translation_record_id", sa.String(36), sa.ForeignKey("translation_records.id"), nullable=True),
        sa.Column("verdict", sa.String(50)),
        sa.Column("checks_passed", postgresql.JSONB(), default=[]),
        sa.Column("checks_failed", postgresql.JSONB(), default=[]),
        sa.Column("rejection_reason", sa.Text(), nullable=True),
        sa.Column("verified_at", sa.DateTime(), server_default=sa.func.now()),
    )

    # fallback_records
    op.create_table(
        "fallback_records",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("session_id", sa.String(36), sa.ForeignKey("translation_sessions.id")),
        sa.Column("trigger_reason", sa.Text()),
        sa.Column("recovery_level", sa.Integer()),
        sa.Column("recovery_action", sa.String(255)),
        sa.Column("outcome", sa.String(50)),
        sa.Column("created_at", sa.DateTime(), server_default=sa.func.now()),
    )
    op.create_index("ix_fallback_records_session_id", "fallback_records", ["session_id"])

    # feedback_records
    op.create_table(
        "feedback_records",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id"), nullable=True),
        sa.Column("session_id", sa.String(36), sa.ForeignKey("translation_sessions.id"), nullable=True),
        sa.Column("translation_record_id", sa.String(36), sa.ForeignKey("translation_records.id"), nullable=True),
        sa.Column("rating", sa.Integer(), nullable=True),
        sa.Column("correct_translation", sa.Text(), nullable=True),
        sa.Column("comment", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(), server_default=sa.func.now()),
    )
    op.create_index("ix_feedback_records_session_id", "feedback_records", ["session_id"])

    # audit_logs
    op.create_table(
        "audit_logs",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("event_type", sa.String(100)),
        sa.Column("actor", sa.String(255), nullable=True),
        sa.Column("target_type", sa.String(100), nullable=True),
        sa.Column("target_id", sa.String(36), nullable=True),
        sa.Column("payload", postgresql.JSONB(), default={}),
        sa.Column("ip_address", sa.String(45), nullable=True),
        sa.Column("created_at", sa.DateTime(), server_default=sa.func.now()),
    )
    op.create_index("ix_audit_logs_event_type", "audit_logs", ["event_type"])
    op.create_index("ix_audit_logs_created_at", "audit_logs", ["created_at"])
    op.create_index("ix_audit_logs_target", "audit_logs", ["target_type", "target_id"])


def downgrade() -> None:
    for tbl in [
        "audit_logs", "feedback_records", "fallback_records",
        "verification_records", "agent_executions", "model_registry",
        "regional_language_resources", "translation_records",
        "sign_vocabulary", "sign_sequences", "recognition_records",
        "translation_sessions", "locality_profiles",
        "user_preferences", "users",
    ]:
        op.drop_table(tbl)
