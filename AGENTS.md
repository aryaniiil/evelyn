# AGENTS.md — Evelyn workspace

Evelyn is built on the **OpenAI Codex Python SDK**: `AsyncCodex` runs every agent turn, while BYOK providers are served by a managed local **OpenCodex gateway** (`vendor/opencodex`, run with Bun) that Codex reaches as a single `model_provider="opencodex"`. The UI is Tauri + Next.js. DeepSeek Harness and its leftover files have been removed from this repository; do not restore them.

## Layout

- `PHASE.md` — original nine-phase programme; treat it as a roadmap, not a description of the current runtime.
- `evelyn/` — Python package: agent runtime (`agent.py`), model/provider catalog (`models.py`), managed local OpenCodex gateway (`opencodex_gateway.py`), Codex client factories (`codex_providers.py`), local settings (`settings.py`), HTTP API and CLI.
- `vendor/opencodex/` — vendored copy of `lidge-jun/opencodex` (see `EVELYN_VENDOR.md` there for the upstream commit and Evelyn's two local changes, including the loopback-only `POST /__evelyn/reload` hot-reload endpoint). Run `bun install` inside it once; never edit upstream files beyond the documented Evelyn changes.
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

Authentication reuses the existing Codex login (`codex login`, `CODEX_API_KEY`, or the in-app device flow) for `codex/*` turns. BYOK providers use keys/endpoints from Settings → Models or the environment (`.env`); Evelyn compiles them into `~/.evelyn/opencodex/config.json` and runs the vendored OpenCodex proxy in an isolated `OPENCODEX_HOME` (with its own isolated `CODEX_HOME`, so the global `~/.codex/config.toml` is never modified) on an ephemeral loopback port. Each conversation stores its workspace folder (Codex runs with that folder as `cwd`); the default workspace is set in Settings → Workspace. Runtime settings, history and the generated gateway config live in `~/.evelyn/` (`EVELYN_CONFIG_DIR` overrides). Do not hardcode keys.

## Rules

- Never use `window.confirm`, `window.alert` or console-only messages for user decisions or feedback. Use a proper in-app dialog (e.g. `components/ConfirmDialog.tsx`) or an in-app notice. No console logging as user-facing feedback.
- Never put credentials or session dumps in Git. Keys belong in `~/.evelyn/settings.json` or `.env`, both of which stay untracked.
- Keep the agent logic in Python; the Tauri frontend only renders and posts user actions.
- Use `AsyncCodex` for server work so concurrent turns do not block.
- Every model runs through the Codex SDK (`AsyncCodex`). Native `codex/*` uses the Codex login; BYOK providers are registered in `evelyn/models.py` and served by `evelyn/opencodex_gateway.py` (vendored OpenCodex), which Codex reaches with one shared client from `codex_providers.py` (`model_provider="opencodex"`, `wire_api="responses"`). LiteLLM remains only the static provider/model catalog. Add providers to `evelyn/models.py`, not in the UI. Do not build a separate tool loop — Codex supplies tools, sandbox, streaming, thinking and thread naming. Settings mutations must hot-reload the gateway (`POST /__evelyn/reload`) without respawning `AsyncCodex`.
- Report only checks you actually ran, and state clearly when no live model turn was possible.
- After every completed change: run the relevant checks, then commit and push to GitHub (`origin`, branch `develop`) using the user's configured git credentials. Never commit credentials, `.env`, `~/.evelyn` data, `node_modules`, or build output.
