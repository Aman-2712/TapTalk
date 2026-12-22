"""
Agent tool registry.
Defines the structured tools the LLM may call through the agent.
The LLM cannot call arbitrary backend functions — only registered tools.
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Callable, Coroutine


@dataclass
class AgentTool:
    name: str
    description: str
    parameters: dict[str, Any]       # JSON Schema
    handler: Callable[..., Coroutine[Any, Any, Any]]


class ToolRegistry:
    def __init__(self) -> None:
        self._tools: dict[str, AgentTool] = {}

    def register(self, tool: AgentTool) -> None:
        self._tools[tool.name] = tool

    def get(self, name: str) -> AgentTool | None:
        return self._tools.get(name)

    def all_tools_schema(self) -> list[dict]:
        return [
            {
                "name": t.name,
                "description": t.description,
                "parameters": t.parameters,
            }
            for t in self._tools.values()
        ]

    async def call(self, name: str, **kwargs) -> Any:
        tool = self._tools.get(name)
        if not tool:
            raise ValueError(f"Unknown tool: {name}")
        return await tool.handler(**kwargs)
