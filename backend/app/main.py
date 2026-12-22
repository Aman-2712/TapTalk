"""
TapTalk FastAPI application factory.
"""
from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.v1.router import v1_router
from app.api.ws.recognition_stream import router as ws_router
from app.core.config import get_settings
from app.core.logging_config import configure_logging, get_logger
from app.core.redis_client import close_redis, get_redis
from app.expert_system_01.model_registry import get_model_registry
from app.providers.ollama_provider import OllamaProvider

logger = get_logger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown lifecycle."""
    settings = get_settings()
    configure_logging(settings.log_level)

    logger.info("taptalk_backend_starting", env=settings.app_env)

    # Initialise model registry (reports NOT_CONFIGURED honestly if no weights)
    registry = get_model_registry()
    logger.info("model_registry_ready", health=registry.health_summary())

    # Redis connection
    try:
        redis = await get_redis()
        await redis.ping()
        logger.info("redis_connected")
    except Exception as exc:
        logger.warning("redis_unavailable", error=str(exc))

    # Discover Ollama models
    ollama = OllamaProvider()
    if ollama.is_configured:
        models = await ollama.discover_models()
        logger.info("ollama_models", available=models)

    yield

    # Shutdown
    await close_redis()
    logger.info("taptalk_backend_stopped")


def create_app() -> FastAPI:
    settings = get_settings()

    app = FastAPI(
        title="TapTalk Hybrid AI Backend",
        description=(
            "Sign language recognition and multilingual translation backend "
            "for the TapTalk assistive communication platform."
        ),
        version="1.0.0",
        lifespan=lifespan,
        docs_url="/docs" if settings.app_env != "production" else None,
        redoc_url="/redoc" if settings.app_env != "production" else None,
    )

    # CORS
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Routers
    app.include_router(v1_router)
    app.include_router(ws_router)

    # Global error handler
    @app.exception_handler(Exception)
    async def global_exception_handler(request: Request, exc: Exception):
        logger.error("unhandled_exception", path=request.url.path, error=str(exc))
        return JSONResponse(
            status_code=500,
            content={
                "error_code": "INTERNAL_ERROR",
                "message": "An unexpected error occurred.",
                "detail": str(exc) if settings.app_env == "development" else None,
            },
        )

    return app


app = create_app()
