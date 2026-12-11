# Work log — handoff for the next agent

Last updated: 2026-12-08 · branch `develop` · `origin` = `https://github.com/aryaniiil/evelyn.git`

Append new entries at the top with date, commit, and a one-line outcome. Keep this file current; `AGENTS.md` links to it.

## Latest

- 2026-12-11 · pending · Provider catalog trimmed from 196 (LiteLLM bulk extension) to a curated 16 (15 + custom): dropped Hugging Face, added OpenCode Go (`https://opencode.ai/inference/go/v1`, openai-chat; verified against official Go docs + ocx registry). Endpoints/adapters cross-checked against vendor/opencodex registry and official Moonshot/Z.AI docs. `_extend_providers()` and its maps deleted; LiteLLM remains only the model-id registry. Regression test guards the minimal set.
- 2026-12-11 · pending · One-command setup: `npm install` then `npm run dev` (via `predev` hook running `scripts/setup.mjs`: pip editable install, vendor `bun install`, frontend install/build when missing). Root `.gitignore` `**/lib/` narrowed to `/lib/` so `ui/frontend/lib/` and `vendor/opencodex/src/lib/` track in git (they were silently excluded). Standing rule added: commit + push after every change.
- 2026-12-11 · pending · Replaced the LiteLLM gateway with a managed local **OpenCodex gateway**: vendored `lidge-jun/opencodex` v2.100.0 at `vendor/opencodex/` (upstream commit `239bfd4806d02ca832568c09a893be70cd8c67a6`, nested `.git` removed, see `EVELYN_VENDOR.md`), run isolated via Bun with its own `OPENCODEX_HOME`/`CODEX_HOME` so global `~/.codex/config.toml` is untouched. Verified exact config schema, adapter ids (`anthropic-key`/`openai-api` aliases avoid opencodex's OAuth-claimed ids), slug routing and `/healthz` from source + live probes. Added loopback-only `POST /__evelyn/reload` in vendor (config hot-reload, same PID/port/key). Python `OpenCodexGateway` compiles settings/env into `config.json`; one shared `AsyncCodex` uses `model_provider="opencodex"`. `litellm_gateway.py` deleted. Verified: 13 pytest tests (incl. real gateway + mock upstream streaming turn), vendor `bun run typecheck` clean, live Evelyn turns through the gateway returned "OK" for both CrowLLM MiniMax (`custom/ab356ecc`) and Gemini 3.5 Flash Lite.
- 2026-12-11 · pending · UI: dropped streams can no longer leave an assistant bubble stuck in "Running"/thinking state (finalised in `App.tsx`, static UI rebuilt); upstream errors are reduced to their readable message; model switches clear the Codex `remote_id` so a new thread is started for the new model; BYOK idle timeout reduced from 2h to 5min. Manual probes: Gemini generateContent and gateway chat completions returned 200 "OK"; CrowLLM `/v1/models` works but `minimax-m3.1-flash:free` intermittently returns 429 "The lane is busy" or hangs. Evelyn MiniMax turn later succeeded end-to-end ("OK").
- 2026-12-11 · pending · Fixed BYOK 401: `LiteLLMGateway.start()` now always regenerates `litellm_config.yaml` so its master key matches the running gateway (a stale config from another process caused "Invalid proxy server token"). Stopped empty `tool` activity cards from unrecognised Codex items; failed turns now emit a readable `error` SSE event. Live Gemini 3.5 Flash test reached Gemini successfully; upstream returned 429 quota exceeded.
- 2026-12-11 · pending · Fixed gateway startup on Windows: LiteLLM has no `-m litellm` module, so the proxy now launches through `litellm_cli.main.proxy_server()`; child runs with `PYTHONIOENCODING=utf-8` (cp1252 crashed on LiteLLM's Unicode banner) and readiness uses `/health/liveliness` with a 60s deadline. Installed `litellm[proxy]` extras. Real proxy + API server verified locally.
- 2026-12-10 · pending · BYOK now routes through a managed local LiteLLM proxy gateway (`evelyn/litellm_gateway.py`) on an ephemeral loopback port with a random master key; one shared Codex client uses `model_provider="litellm"` + `wire_api="responses"`. All LiteLLM providers are discoverable; curated providers stay first. Gateway reloads in place on settings changes. Fixed `FileChangePatchUpdatedNotification` activity and BYOK thread renames. 13 offline tests pass, including a real Codex SDK turn against a mock `/v1/responses` server.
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

Evelyn is a personal agent with a **Next.js desktop UI** and a **Python backend**. Every turn runs through `AsyncCodex`; BYOK providers are served by a managed local OpenCodex gateway (vendored `vendor/opencodex`). DeepSeek Harness and its leftover files were removed. Do not restore them. Home is the default screen; the active UI is monochrome.

### Stack

- UI: Next.js 15 App Router, React 19, TypeScript, Tailwind CSS v4, shadcn, Lucide icons.
- Desktop shell: Tauri v2 (`ui/src-tauri/`).
- Backend: Python FastAPI + `openai-codex` SDK (`evelyn/`) + `evelyn/opencodex_gateway.py` (isolated Bun/OpenCodex proxy for BYOK providers).
- Auth: existing Codex login / `CODEX_API_KEY` for `codex/*`; per-provider keys/endpoints from Settings or `.env` are compiled into `~/.evelyn/opencodex/config.json` and injected into the proxy only. No credentials in Git.

### Important paths

- `AGENTS.md` — standing rules.
- `design.md` — current UI design reference (tokens, shell, components, screens).
- `WORKLOG.md` — this file.
- `evelyn/agent.py` — native + BYOK `AsyncCodex` clients, thread store, Codex login and gateway lifecycle.
- `evelyn/models.py` — provider catalog (all LiteLLM providers), model resolution and availability.
- `evelyn/opencodex_gateway.py` — generates `~/.evelyn/opencodex/config.json`, owns the isolated vendored OpenCodex subprocess, hot-reloads keys/models in place via `POST /__evelyn/reload`.
- `vendor/opencodex/` — vendored `lidge-jun/opencodex` v2.100.0 (Bun/TS proxy); see its `EVELYN_VENDOR.md` for the upstream commit and Evelyn's two local changes.
- `evelyn/codex_providers.py` — native and gateway-backed `AsyncCodex` client factories.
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
- `POST /api/providers/{id}/models/fetch` → `{ models, source, api_base }`; `GET /api/providers/{id}/logo` → PNG
- `GET /api/codex/status`; `POST /api/codex/login/device`; `POST /api/codex/login/api-key`; `POST /api/codex/logout`
- `GET /api/workspaces` → `{ workspaces, current }`; `GET /api/folders?path=` → `{ path, parent, home, roots, folders }`; `POST /api/workspaces/open`
- `POST /api/threads` body `{ model?, workspace? }` → thread summary
- `GET /api/threads` → `{ threads }`; `GET/PATCH/DELETE /api/threads/{id}` (PATCH accepts `title`, `model`, `workspace`)
- `POST /api/threads/{id}/run` body `{ prompt, model?, workspace? }` → `{ thread_id, status, final_response, error, usage, model, model_name, workspace }`
- `POST /api/threads/{id}/run/stream` → SSE `data: {json}\n\n` events: `meta`, `token`, `thinking`, `activity`, `done`, `error`

Thread ids are Evelyn UUIDs; a Codex thread id is stored as `remote_id` when the first Codex turn runs. The UI hardcodes `http://127.0.0.1:8787` in `ui/frontend/lib/api.ts`.

## Verified

- `npm run build:ui` passes and exports to `ui/frontend/out/`.
- `npm run build:ui` rebuilt the static site after the streaming-placeholder fix (Next.js 15 export succeeded).
- `python -m pytest -q tests` → **13 passed** (offline): OpenCodex `config.json` compilation (adapter mapping, key/baseUrl resolution, custom models, loopback `allowPrivateNetwork`), stale-config rewrite, `CodexConfig` gateway overrides, provider/model resolution + routed slugs, thread/workspace persistence, missing-key errors, file-patch activity, and an end-to-end streamed turn through the real vendored gateway + mock chat upstream (verified `meta`, `token`, clean `done`, and that `mock-model` — not the catalog id — reached the upstream).
- `bun run typecheck` in `vendor/opencodex` → **no type errors in 2,842 files** (includes Evelyn's `__evelyn/reload` module; upstream full test suite was not run).
- Live Evelyn turns through the OpenCodex gateway on `127.0.0.1:8787`: CrowLLM MiniMax (`custom/ab356ecc`) and Gemini 3.5 Flash Lite both streamed `token "OK"` → `done completed`. Isolated startup verified to leave global `~/.codex/config.toml` byte-identical.
- `cargo check --manifest-path ui/src-tauri/Cargo.toml` passes (Tauri shell compiles).
- Real gateway subprocess started/stopped successfully; API server checked on `127.0.0.1:8787` → `GET /api/health` 200, `GET /api/models` 200 (196 providers), `GET /api/settings` 200, with no "Codex runtime unavailable" startup error.
- Live Gemini 3.5 Flash streaming turn through the gateway: `meta` + `error` + `done (failed)` with no empty tool cards; the 401 was gone and Gemini replied with HTTP 429 `RESOURCE_EXHAUSTED` (quota), i.e. routing worked end-to-end.
- API exercised on `127.0.0.1:8787`: model listing, thread create/run/delete, provider key save/clear, custom model add/remove, Codex status, drive/folder browsing, workspace persistence on threads. Invalid folder paths return 400. Missing credentials return clear 400/401 messages.
- Browser DOM checks: chat renders, send produces the Codex sign-in error bubble, model picker lists 43 models across 14 providers, Settings renders every provider card, Codex device login displayed a code and `https://auth.openai.com/codex/device`.
- No successful **external** model turn was possible in previous verification sessions: Codex was not signed in, no provider keys were set, and no local Ollama/LM Studio server was running. A real Codex turn returned 401 from `api.openai.com` before sign-in.
- Browser re-verification after the latest UI changes was not possible: the in-app browser disconnected. The UI was type-checked and built; the earlier browser checks (before these changes) passed.

## Not yet verified / known gaps

- Gemini and CrowLLM free tiers remain intermittently rate-limited upstream (429 quota / "lane is busy"); successful live turns were observed through OpenCodex for both. Codex native sign-in was not available, so `codex/*` turns were not verified live.
- The upstream OpenCodex test suite was not run (15k+ tests); only `bun run typecheck`, targeted live probes, and Evelyn's Python suite were run. `serve-options.ts` dispatch for `/__evelyn/reload` was kept line-neutral to respect upstream's 2000-line ratchet.
- Browser re-check after this backend change was not run; the REST and SSE shapes were left unchanged so the frontend needs no edits.
- Tauri window has not been launched after the Next.js migration (`cargo check` passes; launching needs a visible desktop). Re-check `npm run tauri:dev` when a window can be opened.
- Screenshots could not be captured in this session (no visible desktop window); UI checks used the accessibility tree and DOM instead.
- Generated files: `ui/frontend/out/`, `.next/`, `node_modules/`, and `*.tsbuildinfo` are gitignored.
- `inspiration/vercel-design-guidelines.md` and `resend-style-reference.md` are references only; the active design is `design.md`.

## Rules for the next agent

- Do not restore DeepSeek Harness or add its dependencies back.
- Keep shadcn primitives in `components/ui/`; app components in `components/`; chat components in `components/chat/`; screens in `screens/`.
- Keep icons as Lucide React components; no icon font.
- Keep credentials out of Git. Runtime keys live in `~/.evelyn/settings.json` or `.env`; never commit either file. The generated `~/.evelyn/opencodex/config.json` also contains injected keys and is outside the repo.
- Keep the REST and SSE contract in `ui/frontend/lib/api.ts` intact; backend changes must not require frontend edits.
- Settings mutations must call `await agent.gateway.reload(agent.settings)` (hot reload via `POST /__evelyn/reload`) so keys/models take effect without respawning `AsyncCodex`.
- `vendor/opencodex` is a vendored copy: only the two documented Evelyn changes (see `vendor/opencodex/EVELYN_VENDOR.md`) may diverge from upstream; re-vendor by re-cloning and re-applying them.
- After UI changes: `npm run build:ui`, reload the API-served page, check browser console, and append a line here.
- After every completed change: run checks, commit, and push to `origin` (`develop`) with the user's configured git credentials. Never commit credentials, `.env`, `~/.evelyn` data, `node_modules`, or build output.
