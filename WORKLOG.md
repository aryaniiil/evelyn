# Work log — handoff for the next agent

Last updated: 2026-12-08 · branch `develop` · `origin` = `https://github.com/aryaniiil/evelyn.git`

Append new entries at the top with date, commit, and a one-line outcome. Keep this file current; `AGENTS.md` links to it.

## Latest

- 2026-12-10 · `6327bb7d` · All models now run through the Codex SDK: custom providers are registered as Codex `model_providers` with base URL + key, so tools/sandbox/streaming/thinking/naming come from Codex. Verified end-to-end against a mock Responses API (streamed token + done). Removed the hand-rolled LiteLLM tool loop.
- 2026-12-10 · `f754013e` · Cleaned up non-OpenAI tool-call markup (MiniMax-style `<]minimax[>` / `[<invoke>]` delimiters) into readable text plus activity cards instead of raw tokens.
- 2026-12-10 · `fa3fdb76` · Added live streaming: SSE endpoint emits meta (with generated thread title), token deltas, thinking deltas, tool/file activity and done/error; UI renders tokens incrementally with a collapsible Thinking block and activity cards. Verified a live streamed Gemini turn and thread auto-naming.
- 2026-12-09 · `ae3a39f9` · Custom OpenAI-compatible endpoints now prefix bare model ids with `openai/` for LiteLLM and honour any base URL; fetched custom models are saved as real custom models and become selectable. Verified end-to-end against a local mock `/v1` server (`minimax-m3.1-flash:free` → `OK`).
- 2026-12-09 · `387d40f6` · Fixed Gemini 404: LiteLLM now resolves official provider endpoints itself (we only pass an explicit custom base URL); refreshed Gemini model list, default set to `gemini/gemini-3.5-flash-lite` with a verified live turn. Chat header uses the long-form wordmark, chat avatars use `ui/src-tauri/icons/icon.png`, delete uses a proper red-confirm dialog, and `AGENTS.md` forbids `window.confirm`/console-only feedback.
- 2026-12-08 · `2a350cea` · Provider logos use the absolute API URL so they render in Tauri (whose page origin is the Next dev server, not the Python API).
- 2026-12-08 · `f66c9f9b` · Removed Codex from the provider list (16 entries: 15 + custom) and replaced the Moonshot wordmark with its proper square logo; all bundled logos are now the real provider images.
- 2026-12-08 · `efb2c462` · Scoped providers to the user's 15-provider table (plus Codex + custom) with exact base URLs/env keys; chat rename syncs to Codex via `thread.set_name()`; sidebar groups chats by workspace; `npm run tauri` fixed to use `-c ui/src-tauri/tauri.conf.json`, with `beforeDevCommand` and permissive local CORS so the WebView can reach the API.
- 2026-12-08 · `9725a51a` · Removed `aiohttp_openai`; provider setup is now a focused in-dialog flow (required fields only, fetch models, tick to keep) reached from the model picker or chat settings; model selections persist in `model_selection`; logos render on a white tile so dark logos stay visible.
- 2026-12-08 · `9dfb0fe8` · All LiteLLM providers (199) are configurable with Logo.dev branding; provider logos are downloaded into `evelyn/static/providers` and served locally at `/api/providers/{id}/logo`; the model picker shows providers first with models only for configured ones; fixed fallback initials overlapping transparent logos.
- 2026-12-08 · `f4537863` · Chat top nav hidden (sidebar is the navigation); sidebar sections animate in with a staggered slide/fade when entering chat. Hamburger still opens the tab drawer.
- 2026-12-08 · `a2a44100` · Model picker no longer closes when scrolled inside; configured providers sort to the top in white; chat nav shows full right-aligned tab labels; bottom-left profile/settings opens the chat settings dialog; top-right settings button removed.
- 2026-12-08 · `56549132` · Model picker is now a portal with a capped, scrollable list; Home↔Chat shells crossfade and nav items shift into the chat top bar; no engine gets default priority (neutral alphabetical order); chat settings/model configuration now opens in a modal dialog instead of the full Settings screen.
- 2026-12-08 · `a1caeba4` · Removed chat clutter: header model chip, per-thread model/status labels, online status text, empty-state suggestion cards and composer disclaimer. Model picker in the composer kept by user choice.
- 2026-12-08 · `733130b2` · Home is the default screen; UI is monochrome; chat header hamburger opens navigation; workspace/folder picker in Home, chat and Settings; per-thread workspace used as Codex `cwd`; all DeepSeek Harness remnants removed. Pushed to `origin/develop`.
- 2026-12-07 · `ed99db14` · AionUi dark chat workspace + multi-model runtime (Codex SDK + LiteLLM), model picker in the composer and Settings, Codex sign-in flow.
- 2026-12-07 · `3f93f805` · Borrowed AionUi toolbar, assistant cards, Recent panel, and status dot.
- 2026-12-07 · pending · Rebuilt chat transcript with AionUi-style markdown/code rendering: assistant avatar, model chip, hover actions, code cards with language header/copy, think dots, and "Work in a project" pill.

## Current state

Evelyn is a personal agent with a **Next.js desktop UI** and a **Python backend** (Codex SDK + LiteLLM). DeepSeek Harness and its leftover files were removed. Do not restore them. Home is the default screen; the active UI is monochrome.

### Stack

- UI: Next.js 15 App Router, React 19, TypeScript, Tailwind CSS v4, shadcn, Lucide icons.
- Desktop shell: Tauri v2 (`ui/src-tauri/`).
- Backend: Python FastAPI + `openai-codex` SDK (`evelyn/`) + LiteLLM for non-Codex models.
- Auth: existing Codex login / `CODEX_API_KEY`, plus per-provider API keys from Settings or env; no credentials in Git.

### Important paths

- `AGENTS.md` — standing rules.
- `design.md` — current UI design reference (tokens, shell, components, screens).
- `WORKLOG.md` — this file.
- `evelyn/agent.py` — `AsyncCodex` wrapper, LiteLLM routing, thread store and Codex login.
- `evelyn/models.py` — provider catalog, model resolution and availability.
- `evelyn/settings.py` — local settings (providers, keys, default model) and `.env` loader.
- `evelyn/server.py` — local JSON API; serves `ui/frontend/out`.
- `ui/frontend/app/` — Next App Router (`layout.tsx`, `page.tsx`, `globals.css`).
- `ui/frontend/components/chat/` — AionUi-style chat: `ChatView`, `ConversationSidebar`, `MessageList`, `Composer`, `ModelPicker`, `Markdown`.
- `ui/frontend/components/` — shared shell: `App.tsx`, `Sidebar.tsx`.
- `ui/frontend/screens/` — `Home.tsx`, `Settings.tsx`, `PlaceholderScreen.tsx`.
- `ui/frontend/lib/` — `api.ts`, `utils.ts`.
- `ui/frontend/public/assets/` — Evelyn wordmark and favicon.
- `ui/frontend/legacy/` — old vanilla UI, kept for reference, not served.
- `inspiration/` — old design references (Resend, Vercel, monochrome harness UI). Current direction is in `design.md`.

### Run

```bash
npm run dev          # Python API + static UI on http://127.0.0.1:8787
npm run dev:ui       # Next dev server on http://localhost:3000
npm run build:ui     # static export to ui/frontend/out/
npm run tauri:dev    # Tauri window; needs Rust + WebView2
python -m evelyn.cli "task"
```

## What was done recently

- Replaced the chat UI with an AionUi-inspired dark workspace: conversation sidebar, centered transcript, assistant avatar/model chip, markdown + code cards, think dots, and a composer with a model picker. Added a full Settings screen (Models, Profile, Workspace, About).
- Added a multi-model runtime: `evelyn/models.py` catalogs Codex models (from the SDK) plus LiteLLM providers; `evelyn/agent.py` routes Codex models through the Codex SDK and everything else through LiteLLM, with per-thread history persisted to `~/.evelyn/threads.json`.
- Added Codex sign-in (ChatGPT device code or API key) and provider key management. Keys live in `~/.evelyn/settings.json` or environment variables, never in Git.
- `53d3f3ee` — Tightened empty-state spacing, right-aligned icon-only navbar with long wordmark, and rebuilt conversation transcripts using patterns from DeepSeek Harness chat code: centered 748px column, right-aligned user bubbles, assistant action rows (copy/feedback/regenerate), code blocks, and a full composer with mode/model pills.
- `9755f0c9` — Replaced the static Unsplash background with a blurred blue-violet moon horizon that fades without a hard edge; navbar became icon-only.
- `7ea6dec4` — Made the rail↔chat shell change a 300ms crossfade; removed the empty-state bottom gap.
- `23b60090` — Switched to a CSS moon gradient, larger type, and smoother transitions.
- `38d08f4d` — Migrated the UI from Vite to Next.js 15 + shadcn + Tailwind v4. Added `components.json`, `app/`, static export, and integrated `ruixen-moon-chat.tsx`. Old vanilla UI moved to `legacy/`.
- `b521314c` — Added `design.md` as a UI-only reference.
- Earlier commits iterated several dark themes; superseded by the current design. DeepSeek Harness and its npm workspace were removed in `4dd580ce`.

## API contract

- `GET /api/health` → `{ status, engine }`
- `GET /api/models` → `{ models, default_model, providers, codex_authenticated }`
- `GET/PATCH /api/settings`; `PUT/DELETE /api/providers/{id}`; `POST/DELETE /api/models/custom`
- `GET /api/codex/status`; `POST /api/codex/login/device`; `POST /api/codex/login/api-key`; `POST /api/codex/logout`
- `GET /api/workspaces` → `{ workspaces, current }`; `GET /api/folders?path=` → `{ path, parent, home, roots, folders }`
- `POST /api/threads` body `{ model?, workspace? }` → thread summary
- `GET /api/threads` → `{ threads }`; `GET/PATCH/DELETE /api/threads/{id}` (PATCH accepts `title`, `model`, `workspace`)
- `POST /api/threads/{id}/run` body `{ prompt, model?, workspace? }` → `{ thread_id, status, final_response, error, usage, model, model_name, workspace }`

Thread ids are Evelyn UUIDs; a Codex thread id is stored as `remote_id` when the first Codex turn runs. The UI hardcodes `http://127.0.0.1:8787` in `ui/frontend/lib/api.ts`.

## Verified

- `npm run build:ui` passes and exports to `ui/frontend/out/`.
- `python -m pytest -q tests` → 9 passed (offline; includes a stubbed LiteLLM completion and workspace tests).
- `cargo check --manifest-path ui/src-tauri/Cargo.toml` passes (Tauri shell compiles).
- API exercised on `127.0.0.1:8787`: model listing, thread create/run/delete, provider key save/clear, custom model add/remove, Codex status, drive/folder browsing, workspace persistence on threads. Invalid folder paths return 400. Missing credentials return clear 400/401 messages.
- Browser DOM checks: chat renders, send produces the Codex sign-in error bubble, model picker lists 43 models across 14 providers, Settings renders every provider card, Codex device login displayed a code and `https://auth.openai.com/codex/device`.
- No successful live model turn was possible in this session: Codex is not signed in, no provider keys were set during verification, and no local Ollama/LM Studio server is running. A real Codex turn was attempted and returned 401 from `api.openai.com` before sign-in. A Gemini key was added by the user afterwards; no turn was run with it.
- Browser re-verification after the latest UI changes was not possible: the in-app browser disconnected. The UI was type-checked and built; the earlier browser checks (before these changes) passed.

## Not yet verified / known gaps

- Complete a live turn after signing in to Codex, or after adding a provider key / local model server. The LiteLLM path is covered by a stubbed test, not a live provider call.
- Tauri window has not been launched after the Next.js migration (`cargo check` passes; launching needs a visible desktop). Re-check `npm run tauri:dev` when a window can be opened.
- Screenshots could not be captured in this session (no visible desktop window); UI checks used the accessibility tree and DOM instead.
- Generated files: `ui/frontend/out/`, `.next/`, `node_modules/`, and `*.tsbuildinfo` are gitignored.
- `inspiration/vercel-design-guidelines.md` and `resend-style-reference.md` are references only; the active design is `design.md`.

## Rules for the next agent

- Do not restore DeepSeek Harness or add its dependencies back.
- Keep shadcn primitives in `components/ui/`; app components in `components/`; chat components in `components/chat/`; screens in `screens/`.
- Keep icons as Lucide React components; no icon font.
- Keep credentials out of Git. Runtime keys live in `~/.evelyn/settings.json` or `.env`; never commit either file.
- After UI changes: `npm run build:ui`, reload the API-served page, check browser console, and append a line here.
