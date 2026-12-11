# Evelyn

Evelyn is a personal autonomous agent with a **Next.js + Tauri desktop UI** and a **Python backend**. **Every model runs through the OpenAI Codex Python SDK**: `codex/*` models use the existing login, while BYOK providers are served by a managed local OpenCodex proxy (`vendor/opencodex`, driven by `evelyn/opencodex_gateway.py`) that Codex reaches as a single `model_provider="opencodex"`. That gives all models Codex's native tools, workspace sandbox, streaming, reasoning and thread naming. LiteLLM remains only the static provider/model catalog.

## Run

Clone, then two commands — everything else is automatic:

```sh
npm install
npm run dev          # sets up Python + OpenCodex + frontend deps on first run, then serves http://127.0.0.1:8787
```

Requirements: Node 18+, Python 3.10+. Bun is provided by npm (root
`bun` devDependency / on-demand fetch); no global installs needed. The first
`npm run dev` takes a few minutes (pip install, `bun install` in
`vendor/opencodex`, frontend install + build); later runs skip straight to
the server. Optional:

```sh
npm run tauri:dev    # Tauri window (needs Rust + WebView2)
python -m evelyn.cli "Say hello"   # headless one-shot turn
python -m evelyn.cli --list-models
```

## Models and sign-in

- **Home** is the entry point. Open **Chat** from the sidebar or the hamburger button in the chat header.
- Open **Settings → Models** in the app to pick a default model, connect providers, or add a custom LiteLLM model.
- **Codex** uses an existing Codex/ChatGPT login, the in-app *Sign in with ChatGPT* device flow, or `CODEX_API_KEY`.
- Other providers use their API key from Settings or the environment (`.env`). Copy `.env.example` to `.env` and fill in only what you use; never commit it.
- The enabled provider set is a deliberately minimal curated list (15 + custom): OpenAI, Anthropic, Google Gemini, OpenRouter, DeepSeek, xAI, Groq, Together AI, Fireworks AI, Cerebras, Mistral AI, Alibaba Qwen (DashScope), Moonshot AI (Kimi), Zhipu AI (Z.ai), OpenCode Go, and a custom OpenAI-compatible endpoint. Adapters/endpoints are cross-checked against the vendored OpenCodex registry. Codex remains the agent runtime but is no longer listed as a selectable model provider. Each uses the documented base URL and env key shown in `.env.example`. Provider logos are bundled under `evelyn/static/providers/` and served by the API at `/api/providers/{id}/logo`.
- Chats can be renamed from the sidebar (pencil on hover or double-click the title) and are grouped by their workspace/project folder. Codex thread names are kept in sync via `thread.set_name()`.
- `npm run tauri` launches the desktop window; it starts the Next dev server automatically.
- Use **Change folder** on Home, the folder button in the chat composer, or **Settings → Workspace → Change folder** to pick the workspace. Each conversation stores its own folder; Codex runs with it as the working directory. Defaults are saved in `~/.evelyn/settings.json`.
- Settings and conversation history are stored in `~/.evelyn/` (`settings.json`, `threads.json`). Override with `EVELYN_CONFIG_DIR`.
- The UI is monochrome by design; no color accents are used.

## Layout

- `evelyn/` — Python agent runtime (`agent.py`, `codex_providers.py`, `opencodex_gateway.py`, `models.py`, `settings.py`), FastAPI server and CLI.
- `vendor/opencodex/` — vendored OpenCodex proxy (run `bun install` inside it once).
- `ui/frontend/` — Next.js 15 UI (AionUi-inspired dark chat workspace, model picker, Settings).
- `ui/src-tauri/` — Tauri shell.
- `brand/` — Evelyn logo artwork.
