# AGENTS.md — Evelyn workspace

Evelyn is built on the **OpenAI Codex Python SDK** (Codex models) and **LiteLLM** (all other providers) with a Tauri desktop UI. DeepSeek Harness and its leftover files have been removed from this repository; do not restore them.

## Layout

- `PHASE.md` — original nine-phase programme; treat it as a roadmap, not a description of the current runtime.
- `evelyn/` — Python package: agent runtime (`agent.py`), model/provider catalog (`models.py`), local settings (`settings.py`), HTTP API and CLI.
- `ui/` — Tauri application (`ui/src-tauri/`) and a **Next.js 15 + React 19 + TypeScript + Tailwind v4 + shadcn** frontend at `ui/frontend/`. App Router lives in `app/`; shadcn primitives in `components/ui/`; app components in `components/` (chat UI in `components/chat/`); screens in `screens/`; helpers and API client in `lib/`. The old vanilla UI is preserved in `ui/frontend/legacy/` and is not served. **Home is the default entry point**; chat is opened from the sidebar or the chat hamburger menu. The chat is an AionUi-inspired dark workspace with a conversation sidebar, a model picker in the composer and a workspace/folder picker in the header and composer. The active UI is strictly monochrome (white/gray/black) — no color accents. `npm run build:ui` exports a static site to `ui/frontend/out/`, which the Python API and Tauri serve.
- `design.md` — current UI design reference: tokens, shell, components, screens, and interaction rules.
- `WORKLOG.md` — maintained handoff log: what was done, current state, verified checks, known gaps, and rules for the next agent. Read it before making changes and append a line when you finish.
- `brand/` — Evelyn logo/favicon artwork used by the UI.
- `.env.example` — environment variables; copy to `.env` and never commit real credentials.

## Runtime

- `python -m evelyn.cli "task"` — one-shot headless turn.
- `python -m uvicorn evelyn.server:app --host 127.0.0.1 --port 8787` — local JSON API for the Tauri frontend.
- `npm run dev` — starts that API server.
- `npm run dev:ui` — Tauri dev (requires Rust/Cargo and WebView2 on Windows).

Authentication reuses the existing Codex login (`codex login`, `CODEX_API_KEY`, or the in-app device flow). Other models use provider keys from Settings → Models or the environment (`.env`). Each conversation stores its workspace folder (Codex runs with that folder as `cwd`); the default workspace is set in Settings → Workspace. Runtime settings and history live in `~/.evelyn/` (`EVELYN_CONFIG_DIR` overrides). Do not hardcode keys.

## Rules

- Never use `window.confirm`, `window.alert` or console-only messages for user decisions or feedback. Use a proper in-app dialog (e.g. `components/ConfirmDialog.tsx`) or an in-app notice. No console logging as user-facing feedback.
- Never put credentials or session dumps in Git. Keys belong in `~/.evelyn/settings.json` or `.env`, both of which stay untracked.
- Keep the agent logic in Python; the Tauri frontend only renders and posts user actions.
- Use `AsyncCodex` for server work so concurrent turns do not block.
- Every model runs through the Codex SDK. Custom providers are configured with `codex_providers.py` (`model_providers.<id>` overrides + `env_key`); LiteLLM is only used as a static model catalog. Add providers to `evelyn/models.py`, not in the UI. Do not build a separate tool loop — Codex supplies tools, sandbox, streaming, thinking and thread naming.
- Report only checks you actually ran, and state clearly when no live model turn was possible.
