"""
Per-step timeout handling for the agent.
"""
from __future__ import annotations

import asyncio
from typing import Any, Callable, Coroutine, TypeVar

from app.core.config import get_settings
from app.core.logging_config import get_logger

logger = get_logger(__name__)

T = TypeVar("T")


async def run_with_timeout(
    coro: Coroutine[Any, Any, T],
    step_name: str,
    timeout_seconds: float | None = None,
) -> T | None:
    """
    Run a coroutine with a timeout.
    Returns None on timeout rather than raising, so the agent can enter recovery.
    """
    timeout = timeout_seconds or get_settings().ai_request_timeout_seconds
    try:
        return await asyncio.wait_for(coro, timeout=timeout)
    except asyncio.TimeoutError:
        logger.warning("step_timeout", step=step_name, timeout=timeout)
        return None
