"""Local JSON API for the Evelyn Tauri frontend."""

from __future__ import annotations

import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from .agent import EvelynAgent

ROOT = Path(__file__).resolve().parent.parent
FRONTEND = ROOT / "ui" / "frontend" / "out"
if not FRONTEND.is_dir():
    FRONTEND = ROOT / "ui" / "frontend"


@asynccontextmanager
async def lifespan(app: FastAPI):
    agent = EvelynAgent(workspace=os.getenv("EVELYN_WORKSPACE", ROOT))
    await agent.start()
    app.state.agent = agent
    try:
        yield
    finally:
        await agent.close()


app = FastAPI(title="Evelyn API", version="0.1.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://tauri.localhost", "http://localhost", "http://127.0.0.1"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class ThreadCreate(BaseModel):
    model: str | None = None


class TurnRequest(BaseModel):
    prompt: str


def get_agent(request: Any) -> EvelynAgent:
    return request.app.state.agent


@app.get("/api/health")
async def health() -> dict[str, str]:
    return {"status": "ok", "engine": "codex"}


@app.post("/api/threads")
async def create_thread(body: ThreadCreate, request: Request) -> dict[str, str]:
    record = await get_agent(request).create_thread(body.model)
    return {"thread_id": record.id}


@app.get("/api/threads")
async def list_threads(request: Request) -> dict[str, list[dict[str, str | None]]]:
    records = await get_agent(request).list_threads()
    return {"threads": [{"id": r.id, "model": r.model} for r in records]}


@app.post("/api/threads/{thread_id}/run")
async def run_turn(thread_id: str, body: TurnRequest, request: Request) -> dict[str, Any]:
    try:
        return await get_agent(request).run(thread_id, body.prompt)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except Exception as exc:  # Codex auth/transport failures surface to the UI.
        raise HTTPException(status_code=502, detail=str(exc)) from exc


if FRONTEND.is_dir():
    app.mount("/", StaticFiles(directory=FRONTEND, html=True), name="frontend")
