"""Codex SDK clients for arbitrary OpenAI-compatible model providers.

Codex app-server supports custom providers via `model_providers.<id>` config.
We build one AsyncCodex client per configured provider, injecting the API key
through an env var and overriding the provider's base URL at launch.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from openai_codex import AsyncCodex
from openai_codex.client import CodexConfig

from .models import CODEX, PROVIDERS, ResolvedModel, provider_credentials


@dataclass(frozen=True)
class CodexProviderConfig:
    provider_id: str
    model_provider: str
    base_url: str | None
    api_key: str | None


def config_for(resolved: ResolvedModel, settings: dict[str, Any]) -> CodexProviderConfig:
    provider_id = resolved.provider
    if provider_id == CODEX:
        return CodexProviderConfig(CODEX, "", None, None)
    provider = PROVIDERS.get(provider_id)
    saved_api_key, saved_base = provider_credentials(provider_id, settings)
    api_key = resolved.api_key or saved_api_key
    base_url = resolved.base_url or saved_base or (provider.default_base_url if provider else None)
    return CodexProviderConfig(
        provider_id=provider_id,
        model_provider=f"evelyn_{provider_id}",
        base_url=base_url,
        api_key=api_key,
    )


def build_client(config: CodexProviderConfig) -> AsyncCodex:
    """Create an AsyncCodex wired to this provider (official or custom)."""
    if config.provider_id == CODEX:
        return AsyncCodex()

    overrides = [
        f'model_providers.{config.model_provider}.name="{config.provider_id}"',
        "model_providers." + config.model_provider + ".requires_openai_auth=false",
    ]
    if config.base_url:
        overrides.append(f'model_providers.{config.model_provider}.base_url="{config.base_url}"')
    if config.api_key:
        overrides.append(f'model_providers.{config.model_provider}.env_key="EVELYN_PROVIDER_KEY"')

    return AsyncCodex(
        CodexConfig(
            config_overrides=tuple(overrides),
            env={"EVELYN_PROVIDER_KEY": config.api_key or ""},
            client_name="evelyn_codex_sdk",
            client_title="Evelyn Codex SDK",
        )
    )
