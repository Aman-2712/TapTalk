"""Eye tracking calibration, gaze settings and communication resources."""
from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0003"
down_revision: Union[str, None] = "0002"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "calibration_profiles",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id"), nullable=True),
        sa.Column("calibration_status", sa.String(30), nullable=False, server_default="not_started"),
        sa.Column("grid_size", sa.String(10), server_default="4x4"),
        sa.Column("dwell_duration", sa.Integer(), server_default="1500"),
        sa.Column("tracking_mode", sa.String(30), server_default="face"),
        sa.Column("profile_version", sa.Integer(), server_default="1"),
        sa.Column("completed_at", sa.DateTime(), nullable=True),
        sa.Column("validation_score", sa.Float(), nullable=True),
        sa.Column("confirm_selections", sa.Boolean(), server_default=sa.true()),
        sa.Column("measurements", postgresql.JSONB(), server_default="[]"),
        sa.Column("updated_at", sa.DateTime(), server_default=sa.func.now()),
    )
    op.create_index("ix_calibration_profiles_user", "calibration_profiles", ["user_id"])

    op.create_table(
        "gaze_settings",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id"), nullable=True),
        sa.Column("dwell_duration", sa.Integer(), server_default="1500"),
        sa.Column("grid_size", sa.String(10), server_default="4x4"),
        sa.Column("confirm_selections", sa.Boolean(), server_default=sa.true()),
        sa.Column("selection_cooldown_ms", sa.Integer(), server_default="900"),
        sa.Column("stability_threshold", sa.Float(), server_default="0.055"),
        sa.Column("updated_at", sa.DateTime(), server_default=sa.func.now()),
    )
    op.create_index("ix_gaze_settings_user", "gaze_settings", ["user_id"], unique=True)

    op.create_table(
        "communication_vocabulary",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("language_code", sa.String(20), nullable=False),
        sa.Column("category", sa.String(50), nullable=False),
        sa.Column("label", sa.String(255), nullable=False),
        sa.Column("words", postgresql.JSONB(), server_default="[]"),
        sa.Column("is_emergency", sa.Boolean(), server_default=sa.false()),
        sa.Column("is_custom", sa.Boolean(), server_default=sa.false()),
        sa.Column("owner_user_id", sa.String(36), sa.ForeignKey("users.id"), nullable=True),
        sa.Column("usage_count", sa.Integer(), server_default="0"),
        sa.Column("is_active", sa.Boolean(), server_default=sa.true()),
    )
    vocabulary = sa.table(
        "communication_vocabulary",
        sa.column("id", sa.String()),
        sa.column("language_code", sa.String()),
        sa.column("category", sa.String()),
        sa.column("label", sa.String()),
        sa.column("words", postgresql.JSONB()),
        sa.column("is_emergency", sa.Boolean()),
        sa.column("is_custom", sa.Boolean()),
        sa.column("owner_user_id", sa.String()),
        sa.column("usage_count", sa.Integer()),
        sa.column("is_active", sa.Boolean()),
    )
    op.bulk_insert(vocabulary, [
        {"id": "eye-vocab-yes", "language_code": "en-IN", "category": "basic", "label": "Yes", "words": ["yes"], "is_emergency": False, "is_custom": False, "owner_user_id": None, "usage_count": 0, "is_active": True},
        {"id": "eye-vocab-no", "language_code": "en-IN", "category": "basic", "label": "No", "words": ["no"], "is_emergency": False, "is_custom": False, "owner_user_id": None, "usage_count": 0, "is_active": True},
        {"id": "eye-vocab-help", "language_code": "en-IN", "category": "emergency", "label": "Help", "words": ["help"], "is_emergency": True, "is_custom": False, "owner_user_id": None, "usage_count": 0, "is_active": True},
        {"id": "eye-vocab-water", "language_code": "en-IN", "category": "needs", "label": "Water", "words": ["water"], "is_emergency": False, "is_custom": False, "owner_user_id": None, "usage_count": 0, "is_active": True},
        {"id": "eye-vocab-food", "language_code": "en-IN", "category": "needs", "label": "Food", "words": ["food"], "is_emergency": False, "is_custom": False, "owner_user_id": None, "usage_count": 0, "is_active": True},
        {"id": "eye-vocab-pain", "language_code": "en-IN", "category": "health", "label": "Pain", "words": ["pain"], "is_emergency": False, "is_custom": False, "owner_user_id": None, "usage_count": 0, "is_active": True},
    ])
    op.create_table(
        "saved_communication_phrases",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("user_id", sa.String(36), sa.ForeignKey("users.id"), nullable=True),
        sa.Column("language_code", sa.String(20), nullable=False),
        sa.Column("text", sa.Text(), nullable=False),
        sa.Column("usage_count", sa.Integer(), server_default="0"),
        sa.Column("created_at", sa.DateTime(), server_default=sa.func.now()),
    )


def downgrade() -> None:
    op.drop_table("saved_communication_phrases")
    op.drop_table("communication_vocabulary")
    op.drop_index("ix_gaze_settings_user", table_name="gaze_settings")
    op.drop_table("gaze_settings")
    op.drop_index("ix_calibration_profiles_user", table_name="calibration_profiles")
    op.drop_table("calibration_profiles")
