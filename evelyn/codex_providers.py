"""Codex SDK client factories.

Every model runs through ``AsyncCodex``. Native Codex models use the existing
ChatGPT login (or ``CODEX_API_KEY``); BYOK models use one shared client wired
to the managed local OpenCodex gateway as a ``model_provider``.
"""

from __future__ import annotations

import os

from openai_codex import AsyncCodex
from openai_codex.client import CodexConfig


def build_native_codex_client() -> AsyncCodex:
    """Codex client for native ``codex/*`` models and account management."""
    return AsyncCodex()


def build_gateway_codex_client(gateway_base_url: str, gateway_api_key: str) -> AsyncCodex:
    """Single shared Codex client whose model provider is the local gateway.

    ``wire_api="responses"`` makes Codex speak the OpenAI Responses protocol
    to OpenCodex, which translates each routed model to its provider's wire.
    """
    overrides = (
        'model_provider="opencodex"',
        'model_providers.opencodex.name="OpenCodex"',
        f'model_providers.opencodex.base_url="{gateway_base_url}"',
        'model_providers.opencodex.env_key="EVELYN_OPENCODEX_KEY"',
        'model_providers.opencodex.wire_api="responses"',
        "model_providers.opencodex.stream_idle_timeout_ms=7200000",
        "model_providers.opencodex.stream_max_retries=5",
        "model_providers.opencodex.request_max_retries=4",
    )
    return AsyncCodex(
        CodexConfig(
            config_overrides=overrides,
            env={**os.environ, "EVELYN_OPENCODEX_KEY": gateway_api_key},
            client_name="evelyn_opencodex_codex",
            client_title="Evelyn OpenCodex",
        )
    )
