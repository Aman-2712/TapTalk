"""
Health endpoints.
GET /api/v1/health
GET /api/v1/health/providers
GET /api/v1/health/models
"""
from __future__ import annotations

from fastapi import APIRouter

from app.expert_system_01.model_registry import get_model_registry
from app.infrastructure.metrics import get_metrics_snapshot
from app.providers.provider_registry import get_provider_registry
from app.schemas.schemas import HealthResponse, HealthStatus, ModelHealthResponse, ProviderHealthResponse

router = APIRouter(prefix="/health", tags=["health"])


@router.get("", response_model=HealthResponse)
async def health_check():
    return HealthResponse(
        status="ok",
        components=[HealthStatus(status="ok", component="api")],
    )


@router.get("/providers", response_model=ProviderHealthResponse)
async def provider_health():
    registry = get_provider_registry()
    summary = await registry.health_summary()
    return ProviderHealthResponse(
        providers={
            name: HealthStatus(status=status, component=name)
            for name, status in summary.items()
        }
    )


@router.get("/models", response_model=ModelHealthResponse)
async def model_health():
    registry = get_model_registry()
    summary = registry.health_summary()
    return ModelHealthResponse(
        models={
            name: HealthStatus(status=status, component=name)
            for name, status in summary.items()
        }
    )


@router.get("/metrics")
async def metrics():
    return get_metrics_snapshot()
