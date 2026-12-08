"""Offline checks: no live Codex or provider turn is attempted here."""

import asyncio
import importlib
from typing import Any

import pytest

from evelyn.agent import AgentError, EvelynAgent
from evelyn.models import all_models, default_model_id, resolve_model
from evelyn.settings import mask_secret


def test_openai_codex_sdk_is_importable() -> None:
    sdk = importlib.import_module("openai_codex")
    assert hasattr(sdk, "AsyncCodex")
    assert hasattr(sdk, "Sandbox")


def test_agent_starts_without_a_client(tmp_path, monkeypatch) -> None:
    import evelyn.agent as agent_module

    monkeypatch.setattr(agent_module, "THREADS_FILE", tmp_path / "threads.json")
    monkeypatch.setattr(agent_module, "CONFIG_DIR", tmp_path)
    agent = EvelynAgent(workspace=".")
    assert agent.codex is None
    assert agent.threads == {}


def test_mask_secret() -> None:
    assert mask_secret(None) is None
    assert mask_secret("short") == "•••••"
    assert mask_secret("sk-1234567890") == "sk-1…7890"


def test_model_resolution_for_codex_and_litellm() -> None:
    settings = {"providers": {}, "custom_models": []}
    codex = resolve_model("codex/gpt-6.1-sol", settings)
    assert codex.engine == "codex"
    assert codex.model == "gpt-6.1-sol"

    litellm = resolve_model("anthropic/claude-sonnet-4-5", settings)
    assert litellm.engine == "litellm"
    assert litellm.model == "anthropic/claude-sonnet-4-5"
    assert litellm.provider == "anthropic"


def test_default_model_has_no_codex_bias() -> None:
    settings = {"providers": {}, "custom_models": []}
    models = all_models(settings, [{"id": "gpt-6.1-sol", "name": "GPT-6.1-Sol"}], False)
    # Codex is not signed in, so it must not become the default and its models
    # must be hidden. With no keys, only no-key local providers are listed.
    default = default_model_id(settings, models)
    assert default is not None and not default.startswith("codex/")
    assert all(not model["id"].startswith("codex/") for model in models)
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


def test_litellm_turn_with_a_stubbed_completion(tmp_path, monkeypatch) -> None:
    import evelyn.agent as agent_module

    monkeypatch.setattr(agent_module, "THREADS_FILE", tmp_path / "threads.json")
    monkeypatch.setattr(agent_module, "CONFIG_DIR", tmp_path)
    agent = EvelynAgent(workspace=".")
    agent.settings = {
        "providers": {"openai": {"api_key": "test-key"}},
        "custom_models": [],
        "default_model": None,
    }
    thread = asyncio.run(agent.create_thread("openai/gpt-5"))

    class Message:
        content = "Hello from the model"

    class Choice:
        message = Message()

    class Response:
        choices = [Choice()]
        usage = None

    async def fake_acompletion(**kwargs):
        assert kwargs["model"] == "openai/gpt-5"
        assert kwargs["api_key"] == "test-key"
        assert kwargs["messages"][-1] == {"role": "user", "content": "Hi"}
        return Response()

    import litellm

    monkeypatch.setattr(litellm, "acompletion", fake_acompletion)
    result = asyncio.run(agent.run(thread.id, "Hi"))
    assert result["final_response"] == "Hello from the model"
    assert agent.get_thread(thread.id).messages[-1]["role"] == "assistant"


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

    updated = agent.update_thread(thread.id, workspace=str(tmp_path))
    assert updated.workspace == str(tmp_path.resolve())

    with pytest.raises(ValueError, match="does not exist"):
        agent.resolve_workspace(str(tmp_path / "missing"))


def test_litellm_turn_without_a_key_explains_the_fix(tmp_path, monkeypatch) -> None:
    import evelyn.agent as agent_module

    monkeypatch.setattr(agent_module, "THREADS_FILE", tmp_path / "threads.json")
    monkeypatch.setattr(agent_module, "CONFIG_DIR", tmp_path)
    agent = EvelynAgent(workspace=".")
    agent.settings = {"providers": {}, "custom_models": [], "default_model": None}
    thread = asyncio.run(agent.create_thread("openai/gpt-5"))

    with pytest.raises(AgentError) as excinfo:
        asyncio.run(agent.run(thread.id, "Hi"))
    assert "No API key configured for OpenAI" in str(excinfo.value)
    assert excinfo.value.status_code == 400
