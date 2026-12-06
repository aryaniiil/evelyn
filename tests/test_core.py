"""Offline checks: no live Codex turn is attempted here."""

import importlib

from evelyn.agent import EvelynAgent


def test_openai_codex_sdk_is_importable() -> None:
    sdk = importlib.import_module("openai_codex")
    assert hasattr(sdk, "AsyncCodex")
    assert hasattr(sdk, "Sandbox")


def test_agent_starts_without_a_client() -> None:
    agent = EvelynAgent(workspace=".")
    assert agent.codex is None
    assert agent.threads == {}
