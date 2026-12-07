# Work log — handoff for the next agent

Last updated: 2026-12-07 · branch `develop` · `origin` = `https://github.com/aryaniiil/evelyn.git`

Append new entries at the top with date, commit, and a one-line outcome. Keep this file current; `AGENTS.md` links to it.

## Current state

Evelyn is a personal agent with a **Next.js desktop UI** and a **Python Codex SDK backend**. DeepSeek Harness was fully removed on purpose. Do not restore it.

### Stack

- UI: Next.js 15 App Router, React 19, TypeScript, Tailwind CSS v4, shadcn, Lucide icons.
- Desktop shell: Tauri v2 (`ui/src-tauri/`).
- Backend: Python FastAPI + `openai-codex` SDK (`evelyn/`).
- Auth: existing Codex login / `CODEX_API_KEY`; no credentials in Git.

### Important paths

- `AGENTS.md` — standing rules.
- `design.md` — current UI design reference (tokens, shell, components, screens).
- `WORKLOG.md` — this file.
- `evelyn/agent.py` — `AsyncCodex` wrapper and thread store.
- `evelyn/server.py` — local JSON API; serves `ui/frontend/out`.
- `ui/frontend/app/` — Next App Router (`layout.tsx`, `page.tsx`, `globals.css`).
- `ui/frontend/components/ui/` — shadcn primitives and `ruixen-moon-chat.tsx`.
- `ui/frontend/components/` — app shell: `App.tsx`, `TopNav.tsx`, `Sidebar.tsx`, `HistoryPanel.tsx`, `ChatTranscript.tsx`.
- `ui/frontend/screens/` — `Home.tsx`, `PlaceholderScreen.tsx`.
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

- `53d3f3ee` — Tightened empty-state spacing, right-aligned icon-only navbar with long wordmark, and rebuilt conversation transcripts using patterns from DeepSeek Harness chat code: centered 748px column, right-aligned user bubbles, assistant action rows (copy/feedback/regenerate), code blocks, and a full composer with mode/model pills.
- `9755f0c9` — Replaced the static Unsplash background with a blurred blue-violet moon horizon that fades without a hard edge; navbar became icon-only.
- `7ea6dec4` — Made the rail↔chat shell change a 300ms crossfade; removed the empty-state bottom gap.
- `23b60090` — Switched to a CSS moon gradient, larger type, and smoother transitions.
- `38d08f4d` — Migrated the UI from Vite to Next.js 15 + shadcn + Tailwind v4. Added `components.json`, `app/`, static export, and integrated `ruixen-moon-chat.tsx`. Old vanilla UI moved to `legacy/`.
- `b521314c` — Added `design.md` as a UI-only reference.
- Earlier commits iterated several dark themes; superseded by the current design. DeepSeek Harness and its npm workspace were removed in `4dd580ce`.

## API contract

- `GET /api/health` → `{ status, engine }`
- `POST /api/threads` → `{ thread_id }`
- `GET /api/threads` → `{ threads: [{ id, model }] }`
- `POST /api/threads/{id}/run` body `{ prompt }` → `{ thread_id, status, final_response, error, usage }`

The UI hardcodes `http://127.0.0.1:8787` in `ui/frontend/lib/api.ts`.

## Verified

- `npm run build:ui` passes and exports to `ui/frontend/out/`.
- API serves the exported Next app: `GET /` returns 200 with `_next` assets.
- Browser checks: no console errors, wordmark loads, navbar has icons only, nav items right-aligned, moon gradient node present, no Unsplash image.
- `POST /api/threads` succeeded using existing Codex auth.
- `python -m pytest -q tests` passed earlier (2 offline tests).

## Not yet verified / known gaps

- A full live model turn through `POST /api/threads/{id}/run` has **not** been run end-to-end in the UI.
- Tauri window has not been launched after the Next.js migration; `cargo build` of the shell succeeded before migration. Re-check `npm run tauri:dev`.
- Generated files: `ui/frontend/out/`, `.next/`, `node_modules/`, and `*.tsbuildinfo` are gitignored.
- `inspiration/vercel-design-guidelines.md` and `resend-style-reference.md` are references only; the active design is `design.md`.

## Rules for the next agent

- Do not restore DeepSeek Harness or add its dependencies back.
- Keep shadcn primitives in `components/ui/`; app components in `components/`; screens in `screens/`.
- Keep icons as Lucide React components; no icon font.
- Keep credentials out of Git. Report clearly when no live model call was made.
- After UI changes: `npm run build:ui`, reload the API-served page, check browser console, and append a line here.
