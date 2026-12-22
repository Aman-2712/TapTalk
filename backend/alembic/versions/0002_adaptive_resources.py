"""Add adaptive language, sign, locality, provider and model registries.

Revision ID: 0002
Revises: 0001
"""
from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0002"
down_revision: Union[str, None] = "0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "language_registry",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("language_id", sa.String(20), unique=True, nullable=False),
        sa.Column("display_name", sa.String(255), nullable=False),
        sa.Column("locale_code", sa.String(20), nullable=False),
        sa.Column("native_script", sa.String(50), nullable=True),
        sa.Column("regional_variants", postgresql.JSONB(), server_default="[]"),
        sa.Column("speech_config", postgresql.JSONB(), server_default="{}"),
        sa.Column("translation_models", postgresql.JSONB(), server_default="[]"),
        sa.Column("dictionary_resources", postgresql.JSONB(), server_default="[]"),
        sa.Column("grammar_resources", postgresql.JSONB(), server_default="[]"),
        sa.Column("is_enabled", sa.Boolean(), server_default=sa.true()),
    )
    op.create_table(
        "sign_language_registry",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("language_id", sa.String(20), unique=True, nullable=False),
        sa.Column("display_name", sa.String(255), nullable=False),
        sa.Column("dataset_metadata", postgresql.JSONB(), server_default="{}"),
        sa.Column("supported_variants", postgresql.JSONB(), server_default="[]"),
        sa.Column("vocabulary_resource", sa.String(255), nullable=True),
        sa.Column("landmark_config", postgresql.JSONB(), server_default="{}"),
        sa.Column("model_compatibility", postgresql.JSONB(), server_default="[]"),
        sa.Column("temporal_config", postgresql.JSONB(), server_default="{}"),
        sa.Column("linguistic_resources", postgresql.JSONB(), server_default="[]"),
        sa.Column("model_version", sa.String(100), nullable=True),
        sa.Column("evaluation_metrics", postgresql.JSONB(), server_default="{}"),
        sa.Column("is_enabled", sa.Boolean(), server_default=sa.true()),
    )
    op.create_table(
        "locality_registry",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("country", sa.String(100), nullable=False),
        sa.Column("state", sa.String(100), nullable=True),
        sa.Column("district", sa.String(100), nullable=True),
        sa.Column("region", sa.String(100), nullable=True),
        sa.Column("language_id", sa.String(20), nullable=True),
        sa.Column("regional_variant", sa.String(20), nullable=True),
        sa.Column("is_enabled", sa.Boolean(), server_default=sa.true()),
    )
    op.create_table(
        "provider_registry",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("provider_id", sa.String(50), unique=True, nullable=False),
        sa.Column("adapter_class", sa.String(255), nullable=False),
        sa.Column("api_endpoint", sa.String(1024), nullable=True),
        sa.Column("auth_method", sa.String(50), nullable=False),
        sa.Column("available_models", postgresql.JSONB(), server_default="[]"),
        sa.Column("capabilities", postgresql.JSONB(), server_default="{}"),
        sa.Column("cost_class", sa.String(20), nullable=False, server_default="free"),
        sa.Column("rate_limits", postgresql.JSONB(), server_default="{}"),
        sa.Column("timeout_seconds", sa.Integer(), server_default="30"),
        sa.Column("priority", sa.Integer(), server_default="999"),
        sa.Column("is_enabled", sa.Boolean(), server_default=sa.true()),
        sa.Column("fallback_eligible", sa.Boolean(), server_default=sa.true()),
    )
    op.create_table(
        "model_registry_adaptive",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("model_id", sa.String(100), unique=True, nullable=False),
        sa.Column("model_type", sa.String(50), nullable=False),
        sa.Column("model_name", sa.String(255), nullable=False),
        sa.Column("version", sa.String(100), nullable=False),
        sa.Column("capabilities", postgresql.JSONB(), server_default="{}"),
        sa.Column("hardware_requirements", postgresql.JSONB(), server_default="{}"),
        sa.Column("weights_path", sa.String(1024), nullable=True),
        sa.Column("quantization", sa.String(50), nullable=True),
        sa.Column("evaluation_status", sa.String(50), server_default="unevaluated"),
        sa.Column("is_available", sa.Boolean(), server_default=sa.false()),
    )
    op.create_table(
        "recovery_policies",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("policy_id", sa.String(100), unique=True, nullable=False),
        sa.Column("version", sa.String(50), nullable=False),
        sa.Column("strategies", postgresql.JSONB(), server_default="{}"),
        sa.Column("confidence_profiles", postgresql.JSONB(), server_default="{}"),
        sa.Column("is_active", sa.Boolean(), server_default=sa.false()),
    )
    op.create_table(
        "approved_knowledge_resources",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column("resource_type", sa.String(50), nullable=False),
        sa.Column("resource_key", sa.String(255), nullable=False),
        sa.Column("language_id", sa.String(20), nullable=True),
        sa.Column("sign_language_id", sa.String(20), nullable=True),
        sa.Column("regional_variant", sa.String(20), nullable=True),
        sa.Column("payload", postgresql.JSONB(), server_default="{}"),
        sa.Column("is_active", sa.Boolean(), server_default=sa.true()),
    )


def downgrade() -> None:
    for table in [
        "approved_knowledge_resources",
        "recovery_policies",
        "model_registry_adaptive",
        "provider_registry",
        "locality_registry",
        "sign_language_registry",
        "language_registry",
    ]:
        op.drop_table(table)
