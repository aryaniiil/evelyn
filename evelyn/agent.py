"""Async agent runtime used by the Evelyn API and CLI.

Codex models run through the OpenAI Codex SDK (workspace tools included).
Every other model runs through LiteLLM, so Evelyn can talk to OpenAI,
Anthropic, Gemini, DeepSeek, Groq, Mistral, OpenRouter, xAI, local servers and
custom OpenAI-compatible endpoints with the same interface.
"""

from __future__ import annotations

import asyncio
import json
import os
import threading
import time
import uuid
from dataclasses import dataclass, field
from datetime import datetime
from pathlib import Path
from typing import Any, AsyncIterator

from openai_codex import AsyncCodex, Sandbox
from openai_codex.generated.v2_all import (
    AgentMessageDeltaNotification,
    AgentMessageThreadItem,
    CommandExecutionOutputDeltaNotification,
    CommandExecutionThreadItem,
    FileChangeOutputDeltaNotification,
    FileChangePatchUpdatedNotification,
    FileChangeThreadItem,
    ItemCompletedNotification,
    ItemStartedNotification,
    McpToolCallProgressNotification,
    McpToolCallThreadItem,
    PlanThreadItem,
    ReasoningSummaryTextDeltaNotification,
    ReasoningTextDeltaNotification,
    ReasoningThreadItem,
    ThreadTokenUsageUpdatedNotification,
    TurnCompletedNotification,
)

from .models import (
    CODEX,
    PROVIDERS,
    ResolvedModel,
    all_models,
    custom_public,
    default_model_id,
    provider_credentials,
    provider_public,
    resolve_model,
)
from .settings import CONFIG_DIR, load_dotenv, load_settings, save_settings

# Use LiteLLM's bundled model cost map instead of fetching it from GitHub at
# import time (the fetch can block for seconds when the network is slow).
os.environ.setdefault("LITELLM_LOCAL_MODEL_COST_MAP", "True")

THREADS_FILE = CONFIG_DIR / "threads.json"
MAX_STORED_THREADS = 200

SYSTEM_PROMPT = (
    "You are Evelyn, a personal autonomous agent running on the user's computer. "
    "You are direct, capable and concise. Use Markdown when it helps readability. "
    "When you write code, use fenced blocks with a language tag."
)


class AgentError(RuntimeError):
    """An error that should be shown to the user with a specific HTTP status."""

    def __init__(self, message: str, status_code: int = 500) -> None:
        super().__init__(message)
        self.status_code = status_code


def _now_iso() -> str:
    return datetime.now().strftime("%H:%M")


def _drive_roots() -> list[dict[str, str]]:
    """Top-level folders offered by the workspace browser."""
    roots: list[dict[str, str]] = []
    if os.name == "nt":
        import string

        for letter in string.ascii_uppercase:
            path = f"{letter}:\\"
            if os.path.isdir(path):
                roots.append({"name": path, "path": path})
    else:
        for path in (str(Path.home()), "/"):
            if os.path.isdir(path):
                roots.append({"name": path, "path": path})
    return roots


@dataclass
class ThreadRecord:
    """One conversation owned by Evelyn, persisted across restarts."""

    id: str
    model: str | None = None
    title: str = "New conversation"
    engine: str = "codex"
    remote_id: str | None = None
    workspace: str | None = None
    messages: list[dict[str, Any]] = field(default_factory=list)
    created_at: float = field(default_factory=time.time)
    updated_at: float = field(default_factory=time.time)

    def summary(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "model": self.model,
            "title": self.title,
            "engine": self.engine,
            "workspace": self.workspace,
            "message_count": len(self.messages),
            "created_at": self.created_at,
            "updated_at": self.updated_at,
        }

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "model": self.model,
            "title": self.title,
            "engine": self.engine,
            "remote_id": self.remote_id,
            "workspace": self.workspace,
            "messages": self.messages,
            "created_at": self.created_at,
            "updated_at": self.updated_at,
        }

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "ThreadRecord":
        return cls(
            id=str(data.get("id") or uuid.uuid4()),
            model=data.get("model"),
            title=data.get("title") or "New conversation",
            engine=data.get("engine") or "codex",
            remote_id=data.get("remote_id"),
            workspace=data.get("workspace"),
            messages=list(data.get("messages") or []),
            created_at=float(data.get("created_at") or time.time()),
            updated_at=float(data.get("updated_at") or time.time()),
        )


class EvelynAgent:
    """Own the Codex client, the LiteLLM router and the thread store."""

    def __init__(self, workspace: str | Path | None = None) -> None:
        load_dotenv()
        self.workspace = str(Path(workspace or os.getenv("EVELYN_WORKSPACE", Path.cwd())).resolve())
        self.settings = load_settings()
        self._context: AsyncCodex | None = None
        self.codex: Any = None
        self.threads: dict[str, ThreadRecord] = {}
        self._save_lock = threading.Lock()
        self._codex_models_cache: tuple[float, list[dict[str, str]]] | None = None
        self._codex_ready_cache: tuple[float, bool] | None = None
        self._login: dict[str, Any] | None = None
        self._login_task: asyncio.Task[Any] | None = None
        self._load_threads()

    # ------------------------------------------------------------------ Codex
    async def start(self) -> None:
        """Initialize the Codex client. Auth comes from Codex login or env."""
        if self.codex is not None:
            return
        self._context = AsyncCodex()
        try:
            self.codex = await self._context.__aenter__()
        except Exception:
            self._context = None
            raise

    async def close(self) -> None:
        """Release the Codex client and any pending login wait."""
        if self._login_task is not None and not self._login_task.done():
            self._login_task.cancel()
        self._login_task = None
        if self._context is not None:
            await self._context.__aexit__(None, None, None)
            self._context = None
            self.codex = None

    async def codex_models(self) -> list[dict[str, str]]:
        now = time.monotonic()
        if self._codex_models_cache and now - self._codex_models_cache[0] < 60:
            return self._codex_models_cache[1]
        models: list[dict[str, str]] = []
        try:
            await self.start()
            response = await self.codex.models()
            for item in getattr(response, "data", None) or []:
                model_id = getattr(item, "id", None)
                if not model_id:
                    continue
                models.append(
                    {
                        "id": model_id,
                        "name": getattr(item, "display_name", None) or model_id,
                    }
                )
        except Exception:
            models = []
        self._codex_models_cache = (now, models)
        return models

    async def codex_ready(self, *, refresh: bool = False) -> bool:
        """Whether Codex can run a turn (API key env or an authenticated account)."""
        if os.getenv("CODEX_API_KEY"):
            return True
        now = time.monotonic()
        if not refresh and self._codex_ready_cache and now - self._codex_ready_cache[0] < 15:
            return self._codex_ready_cache[1]
        ready = False
        try:
            await self.start()
            account = await self.codex.account()
            ready = getattr(account, "account", None) is not None
        except Exception:
            ready = False
        self._codex_ready_cache = (now, ready)
        return ready

    async def codex_login_device(self) -> dict[str, Any]:
        """Start a ChatGPT device-code login and return the code to show the user."""
        await self.start()
        if self._login_task is not None and not self._login_task.done():
            self._login_task.cancel()
        handle = await self.codex.login_chatgpt_device_code()
        self._login = {
            "login_id": handle.login_id,
            "verification_url": handle.verification_url,
            "user_code": handle.user_code,
            "status": "pending",
            "error": None,
        }

        async def wait_for_login() -> None:
            try:
                await handle.wait()
                self._login = {**(self._login or {}), "status": "complete"}
                self._codex_ready_cache = None
                self._codex_models_cache = None
            except asyncio.CancelledError:
                raise
            except Exception as exc:  # surface a failed login without killing the server
                self._login = {**(self._login or {}), "status": "error", "error": str(exc)}

        self._login_task = asyncio.create_task(wait_for_login())
        return dict(self._login)

    async def codex_login_api_key(self, api_key: str) -> dict[str, Any]:
        await self.start()
        await self.codex.login_api_key(api_key)
        self._codex_ready_cache = None
        return {"authenticated": await self.codex_ready(refresh=True)}

    async def codex_logout(self) -> dict[str, Any]:
        await self.start()
        await self.codex.logout()
        self._codex_ready_cache = None
        return {"authenticated": False}

    async def codex_status(self) -> dict[str, Any]:
        ready = await self.codex_ready()
        login = dict(self._login) if self._login else {"status": "idle"}
        return {"authenticated": ready, "login": login}

    # -------------------------------------------------------------- Workspaces
    def resolve_workspace(self, path: str | Path | None = None) -> str:
        """Validate a workspace path and return its absolute form."""
        candidate = Path(path).expanduser() if path else Path(
            self.settings.get("default_workspace") or self.workspace
        )
        try:
            resolved = candidate.resolve()
        except OSError as exc:
            raise ValueError(f"Invalid folder path: {candidate}") from exc
        if not resolved.is_dir():
            raise ValueError(f"Folder does not exist: {resolved}")
        return str(resolved)

    def workspace_for(self, record: ThreadRecord | None = None) -> str:
        """Workspace used by a conversation, falling back to the default."""
        if record and record.workspace:
            try:
                return self.resolve_workspace(record.workspace)
            except ValueError:
                pass
        return self.resolve_workspace()

    def browse_folders(self, path: str | None = None) -> dict[str, Any]:
        """List child folders of ``path``; list drives when ``path`` is empty."""
        home = str(Path.home().resolve())
        roots = _drive_roots()
        if not path:
            return {"path": None, "parent": None, "home": home, "roots": roots, "folders": []}
        current = Path(self.resolve_workspace(path))
        folders: list[dict[str, str]] = []
        try:
            with os.scandir(current) as entries:
                for entry in entries:
                    try:
                        if not entry.is_dir(follow_symlinks=False) or entry.name.startswith("."):
                            continue
                        folders.append(
                            {"name": entry.name, "path": str(Path(entry.path).resolve())}
                        )
                    except OSError:
                        continue
        except OSError as exc:
            raise ValueError(f"Cannot read folder: {exc}") from exc
        folders.sort(key=lambda item: item["name"].lower())
        parent = str(current.parent) if current.parent != current else None
        return {
            "path": str(current),
            "parent": parent,
            "home": home,
            "roots": roots,
            "folders": folders[:400],
        }

    def workspaces(self) -> list[dict[str, str]]:
        """Quick-access workspaces for the folder picker."""
        items: list[dict[str, str]] = []
        seen: set[str] = set()

        def add(path: str | None, label: str, source: str) -> None:
            if not path or path in seen:
                return
            try:
                resolved = self.resolve_workspace(path)
            except ValueError:
                return
            seen.add(resolved)
            items.append(
                {
                    "path": resolved,
                    "name": label or Path(resolved).name or resolved,
                    "source": source,
                }
            )

        add(self.settings.get("default_workspace"), "Default workspace", "default")
        home = Path.home()
        for name in ("Desktop", "Documents", "Downloads", "Projects"):
            add(str(home / name), name, "shortcut")
        add(str(home), "Home", "shortcut")
        add(self.workspace, Path(self.workspace).name or "Evelyn", "runtime")
        for record in self.list_threads():
            if record.workspace:
                add(record.workspace, Path(record.workspace).name or record.workspace, "recent")
        return items

    # ------------------------------------------------------------------ Models
    def public_providers(self) -> list[dict[str, Any]]:
        providers = [provider_public(provider_id, self.settings) for provider_id in PROVIDERS]
        codex_ready = bool((self._codex_ready_cache or (None, False))[1])
        for provider in providers:
            if provider["id"] == CODEX:
                provider["configured"] = codex_ready
        providers.sort(key=lambda provider: (not provider["configured"], provider["name"].lower()))
        return providers

    async def model_list(self) -> dict[str, Any]:
        models = all_models(self.settings, await self.codex_models(), await self.codex_ready())
        return {
            "models": models,
            "default_model": default_model_id(self.settings, models),
            "providers": self.public_providers(),
            "codex_authenticated": await self.codex_ready(),
        }

    # ------------------------------------------------------------- Persistence
    def _load_threads(self) -> None:
        if not THREADS_FILE.is_file():
            return
        try:
            data = json.loads(THREADS_FILE.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            return
        for item in data.get("threads") or []:
            if not isinstance(item, dict):
                continue
            record = ThreadRecord.from_dict(item)
            self.threads[record.id] = record

    def _save_threads(self) -> None:
        with self._save_lock:
            CONFIG_DIR.mkdir(parents=True, exist_ok=True)
            ordered = sorted(self.threads.values(), key=lambda record: record.updated_at, reverse=True)
            payload = {"threads": [record.to_dict() for record in ordered[:MAX_STORED_THREADS]]}
            tmp = THREADS_FILE.with_suffix(".json.tmp")
            tmp.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
            os.replace(tmp, THREADS_FILE)

    # ----------------------------------------------------------------- Threads
    async def create_thread(
        self, model: str | None = None, workspace: str | None = None
    ) -> ThreadRecord:
        """Create a conversation record. Codex threads are started on first run."""
        if not model:
            listing = await self.model_list()
            model = listing["default_model"]
        record = ThreadRecord(id=str(uuid.uuid4()), model=model, workspace=self.resolve_workspace(workspace))
        if model:
            try:
                record.engine = resolve_model(model, self.settings).engine
            except ValueError:
                record.engine = "litellm"
        self.threads[record.id] = record
        self._save_threads()
        return record

    def list_threads(self) -> list[ThreadRecord]:
        return sorted(self.threads.values(), key=lambda record: record.updated_at, reverse=True)

    def get_thread(self, thread_id: str) -> ThreadRecord:
        record = self.threads.get(thread_id)
        if record is None:
            raise KeyError(f"unknown thread: {thread_id}")
        return record

    def delete_thread(self, thread_id: str) -> None:
        if thread_id not in self.threads:
            raise KeyError(f"unknown thread: {thread_id}")
        del self.threads[thread_id]
        self._save_threads()

    async def update_thread(
        self,
        thread_id: str,
        *,
        title: str | None = None,
        model: str | None = None,
        workspace: str | None = None,
    ) -> ThreadRecord:
        record = self.get_thread(thread_id)
        renamed = False
        if title is not None:
            new_title = title.strip() or record.title
            renamed = new_title != record.title
            record.title = new_title
        if model:
            record.model = model
            try:
                record.engine = resolve_model(model, self.settings).engine
            except ValueError:
                pass
        if workspace:
            record.workspace = self.resolve_workspace(workspace)
        record.updated_at = time.time()
        self._save_threads()
        # Codex supports native thread names; keep the SDK thread in sync.
        if renamed and record.remote_id:
            try:
                await self.start()
                thread = await self.codex.thread_resume(record.remote_id, cwd=self.workspace_for(record))
                await thread.set_name(record.title)
            except Exception:
                pass
        return record

    # -------------------------------------------------------------------- Runs
    async def run(
        self,
        thread_id: str,
        prompt: str,
        model: str | None = None,
        workspace: str | None = None,
    ) -> dict[str, Any]:
        """Run one turn on a thread and return a JSON-safe result."""
        record = self.get_thread(thread_id)
        if model:
            record.model = model
        if workspace:
            record.workspace = self.resolve_workspace(workspace)
        if not record.workspace:
            record.workspace = self.resolve_workspace()
        resolved = resolve_model(record.model, self.settings)
        record.engine = resolved.engine
        if record.title in ("", "New conversation"):
            record.title = prompt.strip().splitlines()[0][:60] or "New conversation"
        record.messages.append(
            {"role": "user", "text": prompt, "time": _now_iso(), "model": resolved.name}
        )
        record.updated_at = time.time()

        try:
            if resolved.engine == "codex":
                result = await self._run_codex(record, resolved, prompt)
            else:
                result = await self._run_litellm(record, resolved, prompt)
        except AgentError as exc:
            self._save_threads()
            raise exc
        except Exception as exc:
            self._save_threads()
            raise AgentError(f"{resolved.provider_name} request failed: {exc}", 502) from exc

        text = result.pop("final_response", None) or ""
        error = result.get("error")
        record.messages.append(
            {
                "role": "assistant",
                "text": text or (f"Error: {error}" if error else "(no response)"),
                "time": _now_iso(),
                "model": resolved.name,
                "error": bool(error and not text),
            }
        )
        record.updated_at = time.time()
        self._save_threads()
        return {
            "thread_id": thread_id,
            "status": result.get("status") or "completed",
            "final_response": text,
            "error": error,
            "usage": result.get("usage"),
            "model": resolved.id,
            "model_name": resolved.name,
            "workspace": record.workspace,
        }

    # ------------------------------------------------------------- Streaming
    async def stream_run(
        self,
        thread_id: str,
        prompt: str,
        model: str | None = None,
        workspace: str | None = None,
    ) -> AsyncIterator[dict[str, Any]]:
        """Yield live events for a turn, then persist the completed message."""
        record = self.get_thread(thread_id)
        if model:
            record.model = model
        if workspace:
            record.workspace = self.resolve_workspace(workspace)
        if not record.workspace:
            record.workspace = self.resolve_workspace()
        resolved = resolve_model(record.model, self.settings)
        record.engine = resolved.engine
        if record.title in ("", "New conversation"):
            record.title = prompt.strip().splitlines()[0][:60] or "New conversation"
        record.messages.append(
            {"role": "user", "text": prompt, "time": _now_iso(), "model": resolved.name}
        )
        record.updated_at = time.time()
        self._save_threads()
        yield {
            "type": "meta",
            "thread_id": thread_id,
            "title": record.title,
            "model": resolved.id,
            "model_name": resolved.name,
        }

        full_text = ""
        thinking = ""
        activities: list[dict[str, Any]] = []
        final: dict[str, Any] = {
            "status": "completed", "final_response": "", "error": None, "usage": None,
        }
        done_received = False
        try:
            if resolved.engine == "codex":
                source = self._stream_codex(record, resolved, prompt)
            else:
                source = self._stream_litellm(record, resolved, prompt)
            async for event in source:
                if event["type"] == "token":
                    full_text += event.get("text") or ""
                elif event["type"] == "thinking":
                    thinking += event.get("text") or ""
                elif event["type"] == "activity":
                    activities.append(event)
                elif event["type"] == "done":
                    final = event
                    done_received = True
                yield event
        except AgentError as exc:
            final = {"status": "error", "final_response": "", "error": str(exc), "usage": None}
            yield {"type": "error", "message": str(exc)}
        except Exception as exc:
            final = {
                "status": "error",
                "final_response": "",
                "error": f"{resolved.provider_name} request failed: {exc}",
                "usage": None,
            }
            yield {"type": "error", "message": final["error"]}

        text = final.get("final_response") or full_text
        error = final.get("error")
        record.messages.append({
            "role": "assistant",
            "text": text or (f"Error: {error}" if error else "(no response)"),
            "time": _now_iso(),
            "model": resolved.name,
            "error": bool(error and not text),
            "thinking": thinking,
            "activities": activities,
        })
        record.updated_at = time.time()
        self._save_threads()
        if not done_received:
            yield {"type": "done", **final}

    @staticmethod
    def _activity_text(item: Any) -> dict[str, Any]:
        kind = str(getattr(item, "type", "tool") or "tool")
        text = ""
        if isinstance(item, CommandExecutionThreadItem):
            text = str(getattr(item, "command", "") or "")
        elif isinstance(item, FileChangeThreadItem):
            changes = getattr(item, "changes", None) or []
            text = f"{len(changes)} file change(s)"
        elif isinstance(item, McpToolCallThreadItem):
            text = f"{getattr(item, 'server', '')}.{getattr(item, 'tool', '')}".strip(".")
        elif isinstance(item, PlanThreadItem):
            text = str(getattr(item, "text", "") or "")
        return {
            "type": "activity",
            "kind": kind,
            "text": text or kind,
            "status": str(getattr(item, "status", "") or ""),
            "id": str(getattr(item, "id", "") or ""),
        }

    async def _stream_codex(
        self, record: ThreadRecord, resolved: ResolvedModel, prompt: str
    ) -> AsyncIterator[dict[str, Any]]:
        await self.start()
        if not await self.codex_ready(refresh=True):
            raise AgentError(
                "Codex is not signed in. Sign in with ChatGPT or set CODEX_API_KEY.", 401
            )
        model = resolved.model or None
        workspace = self.workspace_for(record)
        thread = None
        if record.remote_id:
            try:
                thread = await self.codex.thread_resume(record.remote_id, cwd=workspace, model=model)
            except Exception:
                thread = None
        if thread is None:
            thread = await self.codex.thread_start(
                cwd=workspace, sandbox=Sandbox.workspace_write, model=model
            )
            record.remote_id = thread.id
        if record.title and record.title != "New conversation":
            try:
                await thread.set_name(record.title)
            except Exception:
                pass

        full_text = ""
        turn = await thread.turn(prompt)
        usage: str | None = None
        status = "completed"
        error: str | None = None
        async for event in turn.stream():
            payload = event.payload
            if isinstance(payload, AgentMessageDeltaNotification):
                delta = str(payload.delta or "")
                if delta:
                    full_text += delta
                    yield {"type": "token", "text": delta}
            elif isinstance(payload, (ReasoningTextDeltaNotification, ReasoningSummaryTextDeltaNotification)):
                delta = str(getattr(payload, "delta", None) or getattr(payload, "content", None) or "")
                if delta:
                    yield {"type": "thinking", "text": delta}
            elif isinstance(payload, ItemCompletedNotification):
                item = payload.item
                if isinstance(item, AgentMessageThreadItem) and item.text:
                    if item.text.startswith(full_text):
                        remainder = item.text[len(full_text):]
                        full_text = item.text
                        if remainder:
                            yield {"type": "token", "text": remainder}
                    else:
                        full_text = item.text
                        yield {"type": "token", "text": item.text}
                elif isinstance(item, ReasoningThreadItem):
                    parts = getattr(item, "content", None) or getattr(item, "summary", None) or []
                    text = "".join(
                        str(getattr(part, "text", "") or getattr(part, "root", "") or "")
                        for part in parts if isinstance(part, (str, dict)) or hasattr(part, "text")
                    )
                    if text:
                        yield {"type": "thinking", "text": text}
                else:
                    yield self._activity_text(item)
            elif isinstance(payload, ItemStartedNotification):
                item = payload.item
                if not isinstance(item, AgentMessageThreadItem):
                    yield self._activity_text(item)
            elif isinstance(payload, (
                CommandExecutionOutputDeltaNotification,
                FileChangeOutputDeltaNotification,
                FileChangePatchUpdatedNotification,
                McpToolCallProgressNotification,
            )):
                delta = str(getattr(payload, "delta", None) or getattr(payload, "message", None) or "")
                if delta:
                    yield {
                        "type": "activity",
                        "kind": "output",
                        "text": delta[-300:],
                        "status": "running",
                    }
            elif isinstance(payload, ThreadTokenUsageUpdatedNotification):
                usage = str(payload.token_usage)
            elif isinstance(payload, TurnCompletedNotification):
                status = str(payload.turn.status)
                error = str(payload.turn.error) if payload.turn.error else None
        yield {
            "type": "done",
            "status": status,
            "final_response": full_text,
            "error": error,
            "usage": usage,
        }

    async def _stream_litellm(
        self, record: ThreadRecord, resolved: ResolvedModel, prompt: str
    ) -> AsyncIterator[dict[str, Any]]:
        provider = PROVIDERS.get(resolved.provider)
        if provider and provider.requires_key and not resolved.api_key:
            raise AgentError(f"No API key configured for {resolved.provider_name}.", 400)
        model = resolved.model
        if "/" not in model:
            model = f"openai/{model}"
        history = [
            {"role": message["role"], "content": message.get("text") or ""}
            for message in record.messages
            if not message.get("error") and message.get("text")
        ][-40:]
        workspace = self.workspace_for(record)
        messages = [
            {
                "role": "system",
                "content": f"{SYSTEM_PROMPT}\nThe user's current workspace folder is: {workspace}",
            },
            *history,
        ]
        kwargs: dict[str, Any] = {
            "model": model, "messages": messages, "stream": True,
            "timeout": 180, "drop_params": True,
        }
        if resolved.api_key:
            kwargs["api_key"] = resolved.api_key
        if resolved.base_url:
            kwargs["api_base"] = resolved.base_url
        from litellm import acompletion

        response = await acompletion(**kwargs)
        full_text = ""
        async for chunk in response:
            delta = chunk.choices[0].delta if getattr(chunk, "choices", None) else None
            if delta is None:
                continue
            content = getattr(delta, "content", None) or ""
            if content:
                full_text += content
                yield {"type": "token", "text": content}
            reasoning = (
                getattr(delta, "reasoning_content", None)
                or getattr(delta, "reasoning", None)
                or ""
            )
            if reasoning:
                yield {"type": "thinking", "text": str(reasoning)}
        yield {"type": "done", "status": "completed", "final_response": full_text,
               "error": None, "usage": None}

    async def _run_codex(self, record: ThreadRecord, resolved: ResolvedModel, prompt: str) -> dict[str, Any]:
        await self.start()
        if not await self.codex_ready(refresh=True):
            raise AgentError(
                "Codex is not signed in. Open Settings → Models and sign in with ChatGPT, "
                "or paste a Codex API key.",
                401,
            )
        model = resolved.model or None
        workspace = self.workspace_for(record)
        thread = None
        if record.remote_id:
            try:
                thread = await self.codex.thread_resume(record.remote_id, cwd=workspace, model=model)
            except Exception:
                thread = None
        if thread is None:
            thread = await self.codex.thread_start(
                cwd=workspace, sandbox=Sandbox.workspace_write, model=model
            )
            record.remote_id = thread.id
        if record.title and record.title != "New conversation":
            try:
                await thread.set_name(record.title)
            except Exception:
                pass
        result = await thread.run(prompt)
        error = str(result.error) if result.error is not None else None
        if error and not result.final_response:
            raise AgentError(f"Codex error: {error}", 502)
        return {
            "status": str(result.status),
            "final_response": result.final_response,
            "error": error,
            "usage": str(result.usage) if result.usage is not None else None,
        }

    async def _run_litellm(self, record: ThreadRecord, resolved: ResolvedModel, prompt: str) -> dict[str, Any]:
        provider = PROVIDERS.get(resolved.provider)
        if provider and provider.requires_key and not resolved.api_key:
            raise AgentError(
                f"No API key configured for {resolved.provider_name}. "
                "Add one in Settings → Models.",
                400,
            )
        if not resolved.model:
            raise AgentError("This model has no LiteLLM model id. Edit it in Settings → Models.", 400)

        try:
            from litellm import acompletion
        except ImportError as exc:  # pragma: no cover - dependency is declared
            raise AgentError("LiteLLM is not installed. Run `pip install litellm`.", 500) from exc

        history = [
            {"role": message["role"], "content": message.get("text") or ""}
            for message in record.messages
            if not message.get("error") and message.get("text")
        ][-40:]
        workspace = self.workspace_for(record)
        system_prompt = f"{SYSTEM_PROMPT}\nThe user's current workspace folder is: {workspace}"
        messages = [{"role": "system", "content": system_prompt}, *history]
        # OpenAI-compatible endpoints use bare model ids. LiteLLM needs a
        # provider prefix; `openai/` is the generic OpenAI Chat adapter.
        model = resolved.model
        if "/" not in model:
            model = f"openai/{model}"
        kwargs: dict[str, Any] = {
            "model": model,
            "messages": messages,
            "timeout": 180,
            "drop_params": True,
        }
        if resolved.api_key:
            kwargs["api_key"] = resolved.api_key
        if resolved.base_url:
            kwargs["api_base"] = resolved.base_url

        try:
            response = await acompletion(**kwargs)
        except Exception as exc:
            raise self._friendly_model_error(exc, resolved) from exc

        try:
            content = response.choices[0].message.content or ""
        except (AttributeError, IndexError):
            content = ""
        usage = getattr(response, "usage", None)
        return {
            "status": "completed",
            "final_response": content,
            "error": None,
            "usage": str(usage) if usage is not None else None,
        }

    @staticmethod
    def _friendly_model_error(exc: Exception, resolved: ResolvedModel) -> AgentError:
        name = type(exc).__name__
        text = str(exc)
        lowered = text.lower()
        if "authentication" in name.lower() or "401" in text or "invalid api key" in lowered:
            return AgentError(
                f"{resolved.provider_name} rejected the API key. Check it in Settings → Models.", 401
            )
        if "ratelimit" in name.lower() or "rate limit" in lowered or "429" in text:
            return AgentError(f"{resolved.provider_name} rate limit reached. Try again shortly.", 429)
        if "notfound" in name.lower() or "not found" in lowered or "404" in text:
            detail = text.replace("\n", " ").strip()
            if len(detail) > 220:
                detail = detail[:220] + "…"
            return AgentError(
                f"{resolved.provider_name} rejected `{resolved.model}`: {detail}. "
                "Pick another model in the composer or edit it in chat settings.",
                404,
            )
        if "connection" in name.lower() or "connect" in lowered:
            return AgentError(
                f"Could not reach {resolved.provider_name}"
                + (f" at {resolved.base_url}" if resolved.base_url else "")
                + ". Is the server running?",
                503,
            )
        return AgentError(f"{resolved.provider_name} request failed: {text}", 502)

    # ----------------------------------------------------------------- Settings
    def public_settings(self) -> dict[str, Any]:
        return {
            "default_model": self.settings.get("default_model"),
            "default_workspace": self.settings.get("default_workspace"),
            "model_selection": self.settings.get("model_selection") or {},
            "profile_name": self.settings.get("profile_name"),
            "providers": self.public_providers(),
            "custom_models": [custom_public(entry) for entry in self.settings.get("custom_models") or []],
            "workspace": self.resolve_workspace(),
            "config_dir": str(CONFIG_DIR),
        }

    def update_preferences(
        self,
        *,
        default_model: str | None = None,
        default_workspace: str | None = None,
        model_selection: dict[str, list[str]] | None = None,
        profile_name: str | None = None,
    ) -> dict[str, Any]:
        if default_model is not None:
            if default_model:
                resolve_model(default_model, self.settings)  # validate
            self.settings["default_model"] = default_model or None
        if default_workspace is not None:
            self.settings["default_workspace"] = (
                self.resolve_workspace(default_workspace) if default_workspace else None
            )
        if model_selection is not None:
            self.settings["model_selection"] = {
                str(provider_id): [str(model_id) for model_id in model_ids]
                for provider_id, model_ids in model_selection.items()
                if isinstance(model_ids, list) and model_ids
            }
        if profile_name is not None:
            self.settings["profile_name"] = profile_name
        save_settings(self.settings)
        return self.public_settings()

    def save_provider(
        self,
        provider_id: str,
        *,
        api_key: str | None = None,
        base_url: str | None = None,
    ) -> dict[str, Any]:
        if provider_id not in PROVIDERS:
            raise KeyError(f"unknown provider: {provider_id}")
        entry = self.settings.setdefault("providers", {}).setdefault(provider_id, {})
        if api_key is not None:
            if api_key.strip():
                entry["api_key"] = api_key.strip()
            else:
                entry.pop("api_key", None)
        if base_url is not None:
            if base_url.strip():
                entry["base_url"] = base_url.strip()
            else:
                entry.pop("base_url", None)
        if not entry:
            self.settings["providers"].pop(provider_id, None)
        save_settings(self.settings)
        return provider_public(provider_id, self.settings)

    def clear_provider(self, provider_id: str) -> dict[str, Any]:
        if provider_id not in PROVIDERS:
            raise KeyError(f"unknown provider: {provider_id}")
        self.settings.get("providers", {}).pop(provider_id, None)
        save_settings(self.settings)
        return provider_public(provider_id, self.settings)

    def add_custom_model(
        self,
        *,
        name: str,
        model: str,
        provider: str = "custom",
        api_base: str | None = None,
        api_key: str | None = None,
    ) -> dict[str, Any]:
        if provider not in PROVIDERS:
            raise KeyError(f"unknown provider: {provider}")
        entry = {
            "id": f"custom/{uuid.uuid4().hex[:8]}",
            "name": name.strip() or model.strip(),
            "model": model.strip(),
            "provider": provider,
            "api_base": (api_base or "").strip() or None,
            "api_key": (api_key or "").strip() or None,
        }
        if not entry["model"]:
            raise ValueError("A LiteLLM model id is required, e.g. `anthropic/claude-sonnet-4-5`.")
        self.settings.setdefault("custom_models", []).append(entry)
        save_settings(self.settings)
        return custom_public(entry)

    def remove_custom_model(self, model_id: str) -> None:
        entries = self.settings.get("custom_models") or []
        remaining = [entry for entry in entries if entry.get("id") != model_id]
        if len(remaining) == len(entries):
            raise KeyError(f"unknown custom model: {model_id}")
        self.settings["custom_models"] = remaining
        if self.settings.get("default_model") == model_id:
            self.settings["default_model"] = None
        save_settings(self.settings)

    # --------------------------------------------------------------------- Misc
    def provider_credentials(self, provider_id: str) -> tuple[str | None, str | None]:
        return provider_credentials(provider_id, self.settings)
