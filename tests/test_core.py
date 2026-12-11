"""Offline checks: no live external provider or Codex account is used."""

import asyncio
import importlib
import json
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any

import pytest

from evelyn.agent import AgentError, EvelynAgent
from evelyn.codex_providers import build_gateway_codex_client, build_native_codex_client
from evelyn.models import all_models, default_model_id, resolve_model
from evelyn.opencodex_gateway import ENTRY_POINT, OpenCodexGateway
from evelyn.settings import mask_secret


def test_openai_codex_sdk_is_importable() -> None:
    sdk = importlib.import_module("openai_codex")
    assert hasattr(sdk, "AsyncCodex")
    assert hasattr(sdk, "Sandbox")
    assert importlib.import_module("evelyn.opencodex_gateway") is not None


def test_agent_starts_without_a_client(tmp_path, monkeypatch) -> None:
    import evelyn.agent as agent_module

    monkeypatch.setattr(agent_module, "THREADS_FILE", tmp_path / "threads.json")
    monkeypatch.setattr(agent_module, "CONFIG_DIR", tmp_path)
    agent = EvelynAgent(workspace=".")
    assert agent.codex is None
    assert agent.gateway_codex is None
    assert agent.threads == {}


def test_mask_secret() -> None:
    assert mask_secret(None) is None
    assert mask_secret("short") == "•••••"
    assert mask_secret("sk-1234567890") == "sk-1…7890"


def test_model_resolution_for_codex_and_litellm() -> None:
    settings = {"providers": {}, "custom_models": []}
    codex = resolve_model("codex/gpt-6.1-sol", settings)
    assert codex.engine == "codex"
    assert codex.provider == "codex"
    assert codex.model == "gpt-6.1-sol"

    byok = resolve_model("anthropic/claude-sonnet-4-5", settings)
    assert byok.engine == "litellm"
    # Routed gateway slug: anthropic is registered as anthropic-key in OpenCodex.
    assert byok.model == "anthropic-key/claude-sonnet-4-5"
    assert byok.provider == "anthropic"


def test_provider_catalog_is_minimal() -> None:
    from evelyn.models import PROVIDERS

    # Deliberately curated set only (15 + custom) — no LiteLLM bulk extension.
    assert set(PROVIDERS) == {
        "openai", "anthropic", "gemini", "openrouter", "deepseek", "xai",
        "groq", "together", "fireworks_ai", "cerebras", "mistral",
        "dashscope", "moonshot", "zai", "opencode-go", "custom",
    }
    assert PROVIDERS["opencode-go"].default_base_url == "https://opencode.ai/inference/go/v1"
    resolved = resolve_model("opencode-go/kimi-k2.7-code", {"providers": {}, "custom_models": []})
    assert resolved.provider == "opencode-go"
    assert resolved.model == "opencode-go/kimi-k2.7-code"


def test_default_model_has_no_codex_bias() -> None:
    settings = {"providers": {}, "custom_models": []}
    models = all_models(settings, [{"id": "gpt-6.1-sol", "name": "GPT-6.1-Sol"}], False)
    # With Codex signed out no codex/* model is offered, and no provider-keyed
    # model is exposed until a key/local provider is configured.
    assert all(model["provider"] != "codex" for model in models)
    default = default_model_id(settings, models)
    assert default is None or not default.startswith("codex/")
    assert providers_sorted(models) == sorted(
        providers_sorted(models), key=lambda name: name.lower()
    )


def providers_sorted(models: list[dict[str, Any]]) -> list[str]:
    seen: list[str] = []
    for model in models:
        if model["provider_name"] not in seen:
            seen.append(model["provider_name"])
    return seen


def test_thread_store_round_trip(tmp_path, monkeypatch) -> None:
    import evelyn.agent as agent_module

    monkeypatch.setattr(agent_module, "THREADS_FILE", tmp_path / "threads.json")
    monkeypatch.setattr(agent_module, "CONFIG_DIR", tmp_path)
    agent = EvelynAgent(workspace=".")
    agent.settings = {"providers": {}, "custom_models": [], "default_model": None}

    thread = asyncio.run(agent.create_thread("openai/gpt-5"))
    assert thread.id in agent.threads
    assert agent.get_thread(thread.id).model == "openai/gpt-5"

    agent.delete_thread(thread.id)
    assert agent.threads == {}


def test_workspace_browsing_and_thread_workspace(tmp_path, monkeypatch) -> None:
    import evelyn.agent as agent_module

    monkeypatch.setattr(agent_module, "THREADS_FILE", tmp_path / "threads.json")
    monkeypatch.setattr(agent_module, "CONFIG_DIR", tmp_path)
    agent = EvelynAgent(workspace=str(tmp_path))
    agent.settings = {
        "providers": {}, "custom_models": [], "default_workspace": None, "default_model": None,
    }
    project = tmp_path / "project"
    project.mkdir()

    listing = agent.browse_folders(str(tmp_path))
    assert any(folder["name"] == "project" for folder in listing["folders"])

    thread = asyncio.run(agent.create_thread("openai/gpt-5", str(project)))
    assert thread.workspace == str(project.resolve())
    assert agent.workspace_for(thread) == str(project.resolve())

    updated = asyncio.run(agent.update_thread(thread.id, workspace=str(tmp_path)))
    assert updated.workspace == str(tmp_path.resolve())

    with pytest.raises(ValueError, match="does not exist"):
        agent.resolve_workspace(str(tmp_path / "missing"))


def test_custom_provider_without_key_explains_the_fix(tmp_path, monkeypatch) -> None:
    import evelyn.agent as agent_module

    monkeypatch.setattr(agent_module, "THREADS_FILE", tmp_path / "threads.json")
    monkeypatch.setattr(agent_module, "CONFIG_DIR", tmp_path)
    agent = EvelynAgent(workspace=".")
    agent.settings = {
        "providers": {}, "custom_models": [
            {"id": "custom/nope", "name": "nope", "model": "nope", "provider": "custom"}
        ], "default_model": None,
    }
    thread = asyncio.run(agent.create_thread("custom/nope"))

    with pytest.raises(AgentError) as excinfo:
        asyncio.run(agent.run(thread.id, "Hi"))
    assert "No API key configured for Custom" in str(excinfo.value)
    assert excinfo.value.status_code == 400


# --------------------------------------------------------------------- Gateway
def _gateway_settings() -> dict[str, Any]:
    return {
        "providers": {
            "gemini": {"api_key": "settings-gemini-key"},
            "anthropic": {"api_key": "ant-key"},
            "openai": {"api_key": "oai-key"},
            "custom": {"api_key": "custom-key", "base_url": "http://127.0.0.1:8899/v1"},
        },
        "custom_models": [
            {
                "id": "custom/abc", "name": "mock", "model": "minimax-m3.1-flash:free",
                "provider": "custom", "api_base": "http://127.0.0.1:8899/v1",
                "api_key": "model-key",
            },
            {
                "id": "custom/def", "name": "azure", "model": "azure/my-deployment",
                "provider": "custom", "api_base": "https://example.invalid/v1",
            },
        ],
        "default_model": "custom/abc",
    }


def test_opencodex_write_config(tmp_path, monkeypatch) -> None:
    monkeypatch.setenv("GEMINI_API_KEY", "env-gemini-key")
    gateway = OpenCodexGateway(tmp_path)
    path = gateway.write_config(_gateway_settings())
    assert path == tmp_path / "opencodex" / "config.json"
    data = json.loads(path.read_text(encoding="utf-8"))

    assert data["port"] == gateway.port
    assert data["hostname"] == "127.0.0.1"
    assert data["codexAutoStart"] is False
    assert data["codexShimAutoRestore"] is False
    assert data["defaultProvider"] == "custom-abc"

    providers = data["providers"]
    anthropic = providers["anthropic-key"]
    assert anthropic["adapter"] == "anthropic"
    assert anthropic["baseUrl"] == "https://api.anthropic.com"
    assert anthropic["apiKey"] == "ant-key"

    gemini = providers["gemini"]
    assert gemini["adapter"] == "google"
    assert gemini["baseUrl"] == "https://generativelanguage.googleapis.com"
    assert gemini["apiKey"] == "settings-gemini-key"
    assert "gemini-3.5-flash-lite" in gemini["models"]

    openai = providers["openai-api"]
    assert openai["adapter"] == "openai-responses"
    assert openai["baseUrl"] == "https://api.openai.com/v1"
    assert openai["apiKey"] == "oai-key"

    custom = providers["custom-abc"]
    assert custom["adapter"] == "openai-chat"
    assert custom["baseUrl"] == "http://127.0.0.1:8899/v1"
    assert custom["apiKey"] == "model-key"
    assert custom["models"] == ["minimax-m3.1-flash:free"]
    assert custom["defaultModel"] == "minimax-m3.1-flash:free"
    assert custom["allowPrivateNetwork"] is True

    azure = providers["custom-def"]
    assert azure["models"] == ["azure/my-deployment"]
    assert azure["apiKey"] == "custom-key"

    # Resolve slugs match the registered provider keys.
    settings = _gateway_settings()
    assert resolve_model("anthropic/claude-sonnet-4-5", settings).model == "anthropic-key/claude-sonnet-4-5"
    assert resolve_model("custom/abc", settings).model == "custom-abc/minimax-m3.1-flash:free"

    # Env keys are honoured when nothing is saved in settings.
    from_env = OpenCodexGateway(tmp_path / "env")
    env_data = json.loads(
        from_env.write_config({"providers": {}, "custom_models": []}).read_text(encoding="utf-8")
    )
    assert env_data["providers"]["gemini"]["apiKey"] == "env-gemini-key"


def test_start_rewrites_stale_config(tmp_path, monkeypatch) -> None:
    """A config left by another process must not keep its old port."""
    import evelyn.opencodex_gateway as gateway_module
    from types import SimpleNamespace

    stale = OpenCodexGateway(tmp_path)
    stale.write_config({})  # stale config bound to another port
    gateway = OpenCodexGateway(tmp_path)

    class _FakeProcess:
        stderr = None

        def poll(self) -> None:
            return None

        def terminate(self) -> None:
            return None

        def wait(self, timeout: float | None = None) -> None:
            return None

        def kill(self) -> None:
            return None

    monkeypatch.setattr(gateway_module.subprocess, "Popen", lambda *a, **k: _FakeProcess())
    monkeypatch.setattr(
        gateway_module.httpx, "get",
        lambda *a, **k: SimpleNamespace(status_code=200, text=""),
    )
    gateway.start({})
    data = json.loads(gateway.config_path.read_text(encoding="utf-8"))
    assert data["port"] == gateway.port
    gateway.stop()


def test_codex_client_factories() -> None:
    gateway_url = "http://127.0.0.1:8899/v1"
    key = "sk-evelyn-test"
    client = build_gateway_codex_client(gateway_url, key)
    config = client._client._sync.config
    overrides = config.config_overrides
    assert 'model_provider="opencodex"' in overrides
    assert 'model_providers.opencodex.name="OpenCodex"' in overrides
    assert f'model_providers.opencodex.base_url="{gateway_url}"' in overrides
    assert 'model_providers.opencodex.env_key="EVELYN_OPENCODEX_KEY"' in overrides
    assert 'model_providers.opencodex.wire_api="responses"' in overrides
    assert "model_providers.opencodex.stream_idle_timeout_ms=7200000" in overrides
    assert "model_providers.opencodex.stream_max_retries=5" in overrides
    assert "model_providers.opencodex.request_max_retries=4" in overrides
    assert config.env["EVELYN_OPENCODEX_KEY"] == key
    assert build_native_codex_client() is not None


# ------------------------------------------------------------- Streaming (mock)
class _MockChatUpstreamHandler(BaseHTTPRequestHandler):
    """Minimal OpenAI-compatible chat endpoint used as the gateway upstream."""

    requests: list[dict[str, Any]] = []

    def log_message(self, *_args: Any) -> None:
        pass

    def do_POST(self) -> None:  # noqa: N802 - http.server API
        body = json.loads(self.rfile.read(int(self.headers.get("content-length", "0"))))
        type(self).requests.append(body)
        chunks = [
            {"id": "c1", "object": "chat.completion.chunk", "created": 1,
             "model": body.get("model"),
             "choices": [{"index": 0, "delta": {"content": "OK"}, "finish_reason": None}]},
            {"id": "c1", "object": "chat.completion.chunk", "created": 1,
             "model": body.get("model"),
             "choices": [{"index": 0, "delta": {}, "finish_reason": "stop"}],
             "usage": {"prompt_tokens": 1, "completion_tokens": 1, "total_tokens": 2}},
        ]
        payload = "".join(f"data: {json.dumps(chunk)}\n\n" for chunk in chunks)
        payload += "data: [DONE]\n\n"
        raw = payload.encode()
        self.send_response(200)
        self.send_header("content-type", "text/event-stream")
        self.send_header("content-length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)


def test_stream_run_against_opencodex_gateway(tmp_path, monkeypatch) -> None:
    """Real OpenCodex gateway + mock chat upstream -> EvelynAgent SSE events."""
    import shutil

    import evelyn.agent as agent_module

    if not ENTRY_POINT.is_file() or shutil.which("bun") is None:
        pytest.skip("vendored opencodex or bun runtime unavailable")
    monkeypatch.setattr(agent_module, "THREADS_FILE", tmp_path / "threads.json")
    monkeypatch.setattr(agent_module, "CONFIG_DIR", tmp_path)
    upstream = ThreadingHTTPServer(("127.0.0.1", 0), _MockChatUpstreamHandler)
    upstream_port = upstream.server_address[1]
    threading.Thread(target=upstream.serve_forever, name="mock-upstream", daemon=True).start()
    _MockChatUpstreamHandler.requests.clear()

    async def scenario() -> list[dict[str, Any]]:
        agent = EvelynAgent(workspace=str(tmp_path))
        agent.settings = {
            "providers": {"custom": {"api_key": "mock-key"}},
            "custom_models": [{
                "id": "custom/mock", "name": "mock", "model": "mock-model",
                "provider": "custom",
                "api_base": f"http://127.0.0.1:{upstream_port}/v1",
                "api_key": "mock-key",
            }],
            "default_model": "custom/mock",
            "model_selection": {},
            "default_workspace": str(tmp_path),
        }
        # Point the gateway at this test's isolated config dir.
        agent.gateway = OpenCodexGateway(tmp_path)
        try:
            thread = await agent.create_thread("custom/mock", str(tmp_path))
            return [event async for event in agent.stream_run(thread.id, "hi")]
        finally:
            await agent.close()

    events: list[dict[str, Any]] = []
    try:
        events = asyncio.run(asyncio.wait_for(scenario(), 120))
    finally:
        upstream.shutdown()
        upstream.server_close()

    assert events[0]["type"] == "meta"
    assert events[0]["model"] == "custom/mock"
    # The native upstream model id, not the Evelyn catalog id, reaches the provider.
    assert _MockChatUpstreamHandler.requests
    assert _MockChatUpstreamHandler.requests[0]["model"] == "mock-model"
    assert any(event["type"] == "token" and event.get("text") == "OK" for event in events)
    # Unrecognised Codex items must not render as empty activity cards.
    assert not any(event["type"] == "activity" for event in events)
    done = [event for event in events if event["type"] == "done"]
    assert done and done[-1]["final_response"] == "OK"
    assert done[-1]["error"] is None


def test_file_change_patch_notification_becomes_activity(tmp_path, monkeypatch) -> None:
    import evelyn.agent as agent_module
    from openai_codex.generated.v2_all import FileChangePatchUpdatedNotification

    monkeypatch.setattr(agent_module, "THREADS_FILE", tmp_path / "threads.json")
    monkeypatch.setattr(agent_module, "CONFIG_DIR", tmp_path)
    payload = FileChangePatchUpdatedNotification.model_construct(
        changes=[{"path": "a.txt"}], item_id="c1", thread_id="t1", turn_id="u1",
    )

    class _Notification:
        def __init__(self, value: Any) -> None:
            self.payload = value

    class _Handle:
        async def stream(self):  # type: ignore[no-untyped-def]
            yield _Notification(payload)

    class _Thread:
        async def turn(self, _prompt: str) -> _Handle:
            return _Handle()

        async def set_name(self, _name: str) -> None:
            return None

    agent = EvelynAgent(workspace=str(tmp_path))
    agent.settings = {"providers": {}, "custom_models": [], "default_model": None}
    record = agent_module.ThreadRecord(id="thread-test", model="openai/gpt-5", title="Test")
    resolved = resolve_model("openai/gpt-5", agent.settings)
    async def fake_thread(_self: EvelynAgent, _record: Any, _resolved: Any) -> _Thread:
        return _Thread()

    monkeypatch.setattr(EvelynAgent, "_codex_thread", fake_thread)
    events = asyncio.run(_collect(agent, record, resolved))
    assert any(
        event["type"] == "activity"
        and event["kind"] == "file_change"
        and event["text"] == "1 file patch(es)"
        for event in events
    )


async def _collect(agent: EvelynAgent, record: Any, resolved: Any) -> list[dict[str, Any]]:
    return [event async for event in agent._stream_codex(record, resolved, "hi")]
