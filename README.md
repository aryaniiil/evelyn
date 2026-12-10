# Evelyn

Evelyn is a personal autonomous agent with a **Next.js + Tauri desktop UI** and a **Python backend**. **Every model runs through the OpenAI Codex Python SDK**: Codex models use the existing login, while other providers are registered as Codex `model_providers` with their base URL and API key. That gives all models Codex's native tools, workspace sandbox, streaming, reasoning and thread naming. LiteLLM is used only as a static model-id catalog.

## Run

```sh
python -m pip install -e evelyn
npm run dev          # local API on http://127.0.0.1:8787
npm run tauri:dev    # Tauri window (needs Rust + WebView2)
python -m evelyn.cli "Say hello"   # headless one-shot turn
python -m evelyn.cli --list-models
```

## Models and sign-in

- **Home** is the entry point. Open **Chat** from the sidebar or the hamburger button in the chat header.
- Open **Settings → Models** in the app to pick a default model, connect providers, or add a custom LiteLLM model.
- **Codex** uses an existing Codex/ChatGPT login, the in-app *Sign in with ChatGPT* device flow, or `CODEX_API_KEY`.
- Other providers use their API key from Settings or the environment (`.env`). Copy `.env.example` to `.env` and fill in only what you use; never commit it.
- The enabled provider set is deliberately small: OpenAI, Anthropic, Google Gemini, OpenRouter, DeepSeek, xAI, Groq, Together AI, Fireworks AI, Cerebras, Mistral AI, Alibaba Qwen (DashScope), Moonshot AI (Kimi), Zhipu AI (Z.ai), Hugging Face Router and a custom OpenAI-compatible endpoint. Codex remains the agent runtime but is no longer listed as a selectable model provider. Each uses the documented base URL and env key shown in `.env.example`. Provider logos are bundled under `evelyn/static/providers/` and served by the API at `/api/providers/{id}/logo`.
- Chats can be renamed from the sidebar (pencil on hover or double-click the title) and are grouped by their workspace/project folder. Codex thread names are kept in sync via `thread.set_name()`.
- `npm run tauri` launches the desktop window; it starts the Next dev server automatically.
- Use **Change folder** on Home, the folder button in the chat composer, or **Settings → Workspace → Change folder** to pick the workspace. Each conversation stores its own folder; Codex runs with it as the working directory. Defaults are saved in `~/.evelyn/settings.json`.
- Settings and conversation history are stored in `~/.evelyn/` (`settings.json`, `threads.json`). Override with `EVELYN_CONFIG_DIR`.
- The UI is monochrome by design; no color accents are used.

## Layout

- `evelyn/` — Python agent runtime (`agent.py`, `models.py`, `settings.py`), FastAPI server and CLI.
- `ui/frontend/` — Next.js 15 UI (AionUi-inspired dark chat workspace, model picker, Settings).
- `ui/src-tauri/` — Tauri shell.
- `brand/` — Evelyn logo artwork.
