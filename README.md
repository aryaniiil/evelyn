# Evelyn

Evelyn is an autonomous agent runtime built on the **OpenAI Codex Python SDK** with a **Tauri** desktop UI. DeepSeek Harness is no longer used.

## Run

```sh
python -m pip install -e evelyn
npm run dev          # local API on http://127.0.0.1:8787
npm run tauri:dev    # Tauri window (needs Rust + WebView2)
python -m evelyn.cli "Say hello"   # headless one-shot turn
```

Authentication is reused from an existing Codex login, or set `CODEX_API_KEY`. Copy `.env.example` to `.env` for workspace/port settings; never commit credentials.

## Layout

- `evelyn/` — Python agent wrapper and FastAPI server.
- `ui/frontend/` — web view rendered inside Tauri.
- `ui/src-tauri/` — Tauri shell.
- `brand/` — Evelyn logo artwork.
