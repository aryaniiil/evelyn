# AGENTS.md — Evelyn workspace

Evelyn is built on the **OpenAI Codex Python SDK** with a Tauri desktop UI. DeepSeek Harness is no longer part of this repository.

## Layout

- `PHASE.md` — original nine-phase programme; treat it as a roadmap, not a description of the current runtime.
- `evelyn/` — Python package: Codex agent wrapper, HTTP API, CLI.
- `ui/` — Tauri application (`ui/src-tauri/`) and web frontend (`ui/frontend/`). Each screen is a separate module in `js/screens/`; shared chrome is in `js/components/`, core helpers in `js/core/`, and styles are split into `styles/tokens.css`, `base.css`, `shell.css`, and `components.css`. Visual direction is Gemini-like layered darks: pure black outer canvas, distinct charcoal tones for rail/workspace/panels, separation by surface tone rather than bright hairlines, Inter + monospace, soft rounded panels, one violet accent reserved for developer identifiers. No gradients, glows, shadows, or theme switcher. `inspiration/resend-style-reference.md` remains a typography reference.
- `design.md` — current UI design reference: tokens, shell, components, screens, and interaction rules.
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
