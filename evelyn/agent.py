"""Async Codex wrapper used by the Evelyn API and CLI."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from openai_codex import AsyncCodex, Sandbox


@dataclass
class ThreadRecord:
    """One Codex thread owned by this process."""

    id: str
    model: str | None = None


class EvelynAgent:
    """Own an AsyncCodex client and the threads created for the UI."""

    def __init__(self, workspace: str | Path | None = None) -> None:
        self.workspace = str(Path(workspace or os.getenv("EVELYN_WORKSPACE", Path.cwd())).resolve())
        self._context: AsyncCodex | None = None
        self.codex: Any = None
        self.threads: dict[str, ThreadRecord] = {}

    async def start(self) -> None:
        """Initialize the Codex client. Auth is read from the existing Codex login or env."""
        if self.codex is not None:
            return
        self._context = AsyncCodex()
        self.codex = await self._context.__aenter__()

    async def close(self) -> None:
        """Release the Codex client."""
        if self._context is not None:
            await self._context.__aexit__(None, None, None)
            self._context = None
            self.codex = None

    async def create_thread(self, model: str | None = None) -> ThreadRecord:
        """Start a workspace-write thread and remember its id."""
        if self.codex is None:
            await self.start()
        kwargs: dict[str, Any] = {"cwd": self.workspace, "sandbox": Sandbox.workspace_write}
        if model:
            kwargs["model"] = model
        thread = await self.codex.thread_start(**kwargs)
        record = ThreadRecord(id=thread.id, model=model)
        self.threads[record.id] = record
        return record

    async def list_threads(self) -> list[ThreadRecord]:
        """Return threads created in this process."""
        return list(self.threads.values())

    async def run(self, thread_id: str, prompt: str) -> dict[str, Any]:
        """Run one turn on a known thread and return a JSON-safe result."""
        if thread_id not in self.threads:
            raise KeyError(f"unknown thread: {thread_id}")
        if self.codex is None:
            await self.start()
        thread = await self.codex.thread_resume(thread_id, cwd=self.workspace)
        result = await thread.run(prompt)
        return {
            "thread_id": thread_id,
            "status": str(result.status),
            "final_response": result.final_response,
            "error": str(result.error) if result.error is not None else None,
            "usage": str(result.usage) if result.usage is not None else None,
        }
