"""Local JSON API for the Evelyn desktop UI."""

from __future__ import annotations

import json
import os
import subprocess
import sys
import threading
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any, AsyncIterator

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, StreamingResponse
from pydantic import BaseModel

from .agent import AgentError, EvelynAgent
from .models import LOGO_DIR, logo_filename
from .settings import load_dotenv

load_dotenv()

ROOT = Path(__file__).resolve().parent.parent
FRONTEND = ROOT / "ui" / "frontend" / "out"
if not FRONTEND.is_dir():
    FRONTEND = ROOT / "ui" / "frontend"


def _warm_litellm() -> None:
    """Import LiteLLM in the background; its first import takes ~12s."""
    try:
        import litellm  # noqa: F401
    except Exception:
        pass


@asynccontextmanager
async def lifespan(app: FastAPI):
    agent = EvelynAgent(workspace=os.getenv("EVELYN_WORKSPACE", ROOT))
    try:
        await agent.start()
    except Exception as exc:  # Codex runtime unavailable: LiteLLM models still work.
        print(f"[evelyn] Codex runtime unavailable: {exc}")
    app.state.agent = agent
    threading.Thread(target=_warm_litellm, name="litellm-warmup", daemon=True).start()
    try:
        yield
    finally:
        await agent.close()


app = FastAPI(title="Evelyn API", version="0.2.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    # The desktop WebView can run from tauri://localhost, http://localhost:3000
    # (dev) or the static bundle. All are local, so allow any origin here.
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class ThreadCreate(BaseModel):
    model: str | None = None
    workspace: str | None = None


class ThreadUpdate(BaseModel):
    title: str | None = None
    model: str | None = None
    workspace: str | None = None


class TurnRequest(BaseModel):
    prompt: str
    model: str | None = None
    workspace: str | None = None


class OpenFolderRequest(BaseModel):
    path: str


class FetchModelsRequest(BaseModel):
    api_key: str | None = None
    base_url: str | None = None


class PreferencesUpdate(BaseModel):
    default_model: str | None = None
    default_workspace: str | None = None
    model_selection: dict[str, list[str]] | None = None
    profile_name: str | None = None


class ProviderUpdate(BaseModel):
    api_key: str | None = None
    base_url: str | None = None


class CustomModelCreate(BaseModel):
    name: str = ""
    model: str
    provider: str = "custom"
    api_base: str | None = None
    api_key: str | None = None


class CodexApiKey(BaseModel):
    api_key: str


def get_agent(request: Any) -> EvelynAgent:
    return request.app.state.agent


def _http_error(exc: Exception) -> HTTPException:
    if isinstance(exc, AgentError):
        return HTTPException(status_code=exc.status_code, detail=str(exc))
    if isinstance(exc, KeyError):
        return HTTPException(status_code=404, detail=str(exc).strip("'"))
    if isinstance(exc, ValueError):
        return HTTPException(status_code=400, detail=str(exc))
    return HTTPException(status_code=500, detail=str(exc))


@app.get("/api/health")
async def health() -> dict[str, str]:
    return {"status": "ok", "engine": "codex+litellm"}


# --------------------------------------------------------------------- Models
@app.get("/api/models")
async def models(request: Request) -> dict[str, Any]:
    return await get_agent(request).model_list()


# ------------------------------------------------------------------- Settings
@app.get("/api/settings")
async def get_settings(request: Request) -> dict[str, Any]:
    return get_agent(request).public_settings()


@app.patch("/api/settings")
async def patch_settings(body: PreferencesUpdate, request: Request) -> dict[str, Any]:
    try:
        return get_agent(request).update_preferences(
            default_model=body.default_model,
            default_workspace=body.default_workspace,
            model_selection=body.model_selection,
            profile_name=body.profile_name,
        )
    except Exception as exc:
        raise _http_error(exc) from exc


# ---------------------------------------------------------------- Workspaces
@app.get("/api/workspaces")
async def workspaces(request: Request) -> dict[str, Any]:
    agent = get_agent(request)
    return {"workspaces": agent.workspaces(), "current": agent.resolve_workspace()}


@app.post("/api/workspaces/open")
async def open_workspace_folder(body: OpenFolderRequest, request: Request) -> dict[str, Any]:
    """Open a folder in the operating system's file explorer."""
    path = get_agent(request).resolve_workspace(body.path)
    try:
        if sys.platform == "win32":
            subprocess.Popen(["explorer", path])
        elif sys.platform == "darwin":
            subprocess.Popen(["open", path])
        else:
            subprocess.Popen(["xdg-open", path])
    except OSError as exc:
        raise HTTPException(status_code=500, detail=f"Could not open folder: {exc}") from exc
    return {"opened": path}


@app.get("/api/folders")
async def folders(request: Request, path: str | None = None) -> dict[str, Any]:
    try:
        return get_agent(request).browse_folders(path)
    except Exception as exc:
        raise _http_error(exc) from exc


@app.get("/api/providers/{provider_id}/logo")
async def provider_logo(provider_id: str) -> FileResponse:
    """Bundled provider logo; no runtime dependency on a third-party CDN."""
    path = LOGO_DIR / logo_filename(provider_id)
    if not path.is_file():
        raise HTTPException(status_code=404, detail="no bundled logo for this provider")
    return FileResponse(path, media_type="image/png", headers={"Cache-Control": "public, max-age=86400"})


@app.post("/api/providers/{provider_id}/models/fetch")
async def fetch_models(provider_id: str, body: FetchModelsRequest, request: Request) -> dict[str, Any]:
    from .models import fetch_provider_models

    try:
        return fetch_provider_models(provider_id, body.api_key, body.base_url)
    except Exception as exc:
        raise _http_error(exc) from exc


@app.put("/api/providers/{provider_id}")
async def put_provider(provider_id: str, body: ProviderUpdate, request: Request) -> dict[str, Any]:
    try:
        return get_agent(request).save_provider(
            provider_id, api_key=body.api_key, base_url=body.base_url
        )
    except Exception as exc:
        raise _http_error(exc) from exc


@app.delete("/api/providers/{provider_id}")
async def delete_provider(provider_id: str, request: Request) -> dict[str, Any]:
    try:
        return get_agent(request).clear_provider(provider_id)
    except Exception as exc:
        raise _http_error(exc) from exc


@app.post("/api/models/custom")
async def add_custom_model(body: CustomModelCreate, request: Request) -> dict[str, Any]:
    try:
        return get_agent(request).add_custom_model(
            name=body.name,
            model=body.model,
            provider=body.provider,
            api_base=body.api_base,
            api_key=body.api_key,
        )
    except Exception as exc:
        raise _http_error(exc) from exc


@app.delete("/api/models/custom/{model_id:path}")
async def remove_custom_model(model_id: str, request: Request) -> dict[str, str]:
    try:
        get_agent(request).remove_custom_model(model_id)
    except Exception as exc:
        raise _http_error(exc) from exc
    return {"status": "removed"}


# ---------------------------------------------------------------------- Codex
@app.get("/api/codex/status")
async def codex_status(request: Request) -> dict[str, Any]:
    return await get_agent(request).codex_status()


@app.post("/api/codex/login/device")
async def codex_login_device(request: Request) -> dict[str, Any]:
    try:
        return await get_agent(request).codex_login_device()
    except Exception as exc:
        raise _http_error(exc) from exc


@app.post("/api/codex/login/api-key")
async def codex_login_api_key(body: CodexApiKey, request: Request) -> dict[str, Any]:
    try:
        return await get_agent(request).codex_login_api_key(body.api_key)
    except Exception as exc:
        raise _http_error(exc) from exc


@app.post("/api/codex/logout")
async def codex_logout(request: Request) -> dict[str, Any]:
    try:
        return await get_agent(request).codex_logout()
    except Exception as exc:
        raise _http_error(exc) from exc


# -------------------------------------------------------------------- Threads
@app.post("/api/threads")
async def create_thread(body: ThreadCreate, request: Request) -> dict[str, Any]:
    try:
        record = await get_agent(request).create_thread(body.model, body.workspace)
    except Exception as exc:
        raise _http_error(exc) from exc
    return record.summary()


@app.get("/api/threads")
async def list_threads(request: Request) -> dict[str, Any]:
    records = get_agent(request).list_threads()
    return {"threads": [record.summary() for record in records]}


@app.get("/api/threads/{thread_id}")
async def get_thread(thread_id: str, request: Request) -> dict[str, Any]:
    try:
        record = get_agent(request).get_thread(thread_id)
    except Exception as exc:
        raise _http_error(exc) from exc
    return record.to_dict()


@app.patch("/api/threads/{thread_id}")
async def update_thread(thread_id: str, body: ThreadUpdate, request: Request) -> dict[str, Any]:
    try:
        record = await get_agent(request).update_thread(
            thread_id, title=body.title, model=body.model, workspace=body.workspace
        )
    except Exception as exc:
        raise _http_error(exc) from exc
    return record.summary()


@app.delete("/api/threads/{thread_id}")
async def delete_thread(thread_id: str, request: Request) -> dict[str, str]:
    try:
        get_agent(request).delete_thread(thread_id)
    except Exception as exc:
        raise _http_error(exc) from exc
    return {"status": "deleted"}


@app.post("/api/threads/{thread_id}/run")
async def run_turn(thread_id: str, body: TurnRequest, request: Request) -> dict[str, Any]:
    try:
        return await get_agent(request).run(thread_id, body.prompt, body.model, body.workspace)
    except Exception as exc:
        raise _http_error(exc) from exc


@app.post("/api/threads/{thread_id}/run/stream")
async def run_turn_stream(thread_id: str, body: TurnRequest, request: Request) -> StreamingResponse:
    agent = get_agent(request)

    async def events() -> AsyncIterator[str]:
        try:
            async for event in agent.stream_run(thread_id, body.prompt, body.model, body.workspace):
                yield f"data: {json.dumps(event, ensure_ascii=False)}\n\n"
        except Exception as exc:
            payload = {"type": "error", "message": str(exc)}
            yield f"data: {json.dumps(payload, ensure_ascii=False)}\n\n"

    return StreamingResponse(
        events(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


if FRONTEND.is_dir():
    app.mount("/", StaticFiles(directory=FRONTEND, html=True), name="frontend")
