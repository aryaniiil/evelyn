# AGENTS.md — Evelyn workspace

Evelyn is built on the **OpenAI Codex Python SDK** with a Tauri desktop UI. DeepSeek Harness is no longer part of this repository.

## Layout

- `PHASE.md` — original nine-phase programme; treat it as a roadmap, not a description of the current runtime.
- `evelyn/` — Python package: Codex agent wrapper, HTTP API, CLI.
- `ui/` — Tauri application (`ui/src-tauri/`) and a **Next.js 15 + React 19 + TypeScript + Tailwind v4 + shadcn** frontend at `ui/frontend/`. App Router lives in `app/`; shadcn primitives in `components/ui/`; app components in `components/`; screens in `screens/`; helpers and API client in `lib/`. The old vanilla UI is preserved in `ui/frontend/legacy/` and is not served. Chat uses the Ruixen Moon composer with a top navbar and left chat history. `npm run build:ui` exports a static site to `ui/frontend/out/`, which the Python API and Tauri serve.
- `design.md` — current UI design reference: tokens, shell, components, screens, and interaction rules.
- `WORKLOG.md` — maintained handoff log: what was done, current state, verified checks, known gaps, and rules for the next agent. Read it before making changes and append a line when you finish.
- `brand/` — Evelyn logo/favicon artwork used by the UI.
- `.env.example` — environment variables; copy to `.env` and never commit real credentials.

## Runtime

- `python -m evelyn.cli "task"` — one-shot headless turn.
- `python -m uvicorn evelyn.server:app --host 127.0.0.1 --port 8787` — local JSON API for the Tauri frontend.
- `npm run dev` — starts that API server.
- `npm run dev:ui` — Tauri dev (requires Rust/Cargo and WebView2 on Windows).

Authentication reuses the existing Codex login (`codex login`, `CODEX_API_KEY`, or the SDK login flows). Do not hardcode keys.

## Rules

- Never put credentials or session dumps in Git.
- Keep the agent logic in Python; the Tauri frontend only renders and posts user actions.
- Use `AsyncCodex` for server work so concurrent turns do not block.
- Report only checks you actually ran, and state clearly when no live model turn was possible.
