"""Model catalog and provider resolution for Evelyn.

Codex models are handled by the ``openai_codex`` SDK. Every other provider is
routed through LiteLLM, which gives Evelyn one interface for OpenAI,
Anthropic, Gemini, DeepSeek, Groq, Mistral, OpenRouter, xAI, local Ollama /
LM Studio and any custom OpenAI-compatible endpoint.
"""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from typing import Any

from .settings import mask_secret

CODEX = "codex"


@dataclass(frozen=True)
class Provider:
    id: str
    name: str
    kind: str  # "codex" or "litellm"
    env_keys: tuple[str, ...] = ()
    default_base_url: str | None = None
    requires_key: bool = True
    hint: str = ""


PROVIDERS: dict[str, Provider] = {
    "codex": Provider(
        "codex", "Codex", "codex", ("CODEX_API_KEY",), requires_key=False,
        hint="Uses your Codex / ChatGPT login, or CODEX_API_KEY.",
    ),
    "openai": Provider("openai", "OpenAI", "litellm", ("OPENAI_API_KEY",)),
    "anthropic": Provider("anthropic", "Anthropic", "litellm", ("ANTHROPIC_API_KEY",)),
    "gemini": Provider("gemini", "Google Gemini", "litellm", ("GEMINI_API_KEY", "GOOGLE_API_KEY")),
    "deepseek": Provider("deepseek", "DeepSeek", "litellm", ("DEEPSEEK_API_KEY",)),
    "groq": Provider("groq", "Groq", "litellm", ("GROQ_API_KEY",)),
    "mistral": Provider("mistral", "Mistral", "litellm", ("MISTRAL_API_KEY",)),
    "openrouter": Provider("openrouter", "OpenRouter", "litellm", ("OPENROUTER_API_KEY",)),
    "xai": Provider("xai", "xAI", "litellm", ("XAI_API_KEY",)),
    "together": Provider("together", "Together AI", "litellm", ("TOGETHER_API_KEY", "TOGETHER_AI_API_KEY")),
    "perplexity": Provider("perplexity", "Perplexity", "litellm", ("PERPLEXITY_API_KEY", "PPLX_API_KEY")),
    "ollama": Provider(
        "ollama", "Ollama (local)", "litellm", (), "http://localhost:11434",
        requires_key=False, hint="Run `ollama serve`; model IDs must exist locally.",
    ),
    "lmstudio": Provider(
        "lmstudio", "LM Studio (local)", "litellm", (), "http://localhost:1234/v1",
        requires_key=False, hint="Start the LM Studio local server and load a model.",
    ),
    "custom": Provider(
        "custom", "Custom / OpenAI-compatible", "litellm", ("CUSTOM_API_KEY",),
        hint="Use a full LiteLLM model string such as `azure/my-deployment`.",
    ),
}


@dataclass(frozen=True)
class ModelSpec:
    id: str
    name: str
    provider: str
    litellm_model: str | None = None
    codex_model: str | None = None
    description: str = ""


def _m(provider: str, model: str, name: str, description: str = "") -> ModelSpec:
    return ModelSpec(f"{provider}/{model}", name, provider, litellm_model=f"{provider}/{model}", description=description)


# Curated shortlist. Anything else can be added from Settings -> Models as a
# custom model using its LiteLLM model string.
STATIC_MODELS: list[ModelSpec] = [
    # OpenAI
    _m("openai", "gpt-5", "GPT-5"),
    _m("openai", "gpt-5-mini", "GPT-5 mini"),
    _m("openai", "gpt-4.1", "GPT-4.1"),
    _m("openai", "gpt-4o", "GPT-4o"),
    _m("openai", "o3", "o3"),
    _m("openai", "o4-mini", "o4-mini"),
    # Anthropic
    _m("anthropic", "claude-opus-4-7-20260416", "Claude Opus 4.7"),
    _m("anthropic", "claude-sonnet-4-5", "Claude Sonnet 4.5"),
    _m("anthropic", "claude-haiku-4-5", "Claude Haiku 4.5"),
    # Google Gemini
    _m("gemini", "gemini-3.1-pro-preview", "Gemini 3.1 Pro"),
    _m("gemini", "gemini-3.5-flash", "Gemini 3.5 Flash"),
    _m("gemini", "gemini-2.5-pro", "Gemini 2.5 Pro"),
    _m("gemini", "gemini-2.5-flash", "Gemini 2.5 Flash"),
    # DeepSeek
    _m("deepseek", "deepseek-chat", "DeepSeek Chat"),
    _m("deepseek", "deepseek-reasoner", "DeepSeek Reasoner"),
    _m("deepseek", "deepseek-v4-pro", "DeepSeek V4 Pro"),
    _m("deepseek", "deepseek-v4-flash", "DeepSeek V4 Flash"),
    # Groq
    _m("groq", "llama-3.3-70b-versatile", "Llama 3.3 70B"),
    _m("groq", "mixtral-8x7b-32768", "Mixtral 8x7B"),
    _m("groq", "deepseek-r1-distill-llama-70b", "DeepSeek R1 Distill 70B"),
    # Mistral
    _m("mistral", "mistral-large-latest", "Mistral Large"),
    _m("mistral", "mistral-small-latest", "Mistral Small"),
    _m("mistral", "codestral-latest", "Codestral"),
    # OpenRouter
    _m("openrouter", "anthropic/claude-sonnet-4.5", "Claude Sonnet 4.5 (OpenRouter)"),
    _m("openrouter", "openai/gpt-5", "GPT-5 (OpenRouter)"),
    _m("openrouter", "google/gemini-2.5-pro", "Gemini 2.5 Pro (OpenRouter)"),
    _m("openrouter", "deepseek/deepseek-chat", "DeepSeek Chat (OpenRouter)"),
    # xAI
    _m("xai", "grok-4.5", "Grok 4.5"),
    _m("xai", "grok-4.20", "Grok 4.20"),
    _m("xai", "grok-4.3", "Grok 4.3"),
    # Local servers
    _m("ollama", "llama3.2", "Llama 3.2 (Ollama)"),
    _m("ollama", "qwen2.5-coder", "Qwen 2.5 Coder (Ollama)"),
    _m("ollama", "deepseek-r1", "DeepSeek R1 (Ollama)"),
    # Aggregators
    _m("together", "deepseek-r1", "DeepSeek R1 (Together)"),
    _m("perplexity", "sonar-pro", "Sonar Pro"),
]

STATIC_BY_ID = {spec.id: spec for spec in STATIC_MODELS}


@dataclass
class ResolvedModel:
    id: str
    name: str
    provider: str
    provider_name: str
    engine: str  # "codex" or "litellm"
    model: str  # Codex model id or LiteLLM model string
    api_key: str | None = None
    base_url: str | None = None
    extra: dict[str, Any] = field(default_factory=dict)


def provider_credentials(provider_id: str, settings: dict[str, Any]) -> tuple[str | None, str | None]:
    """Resolve API key and base URL for a provider (settings first, then env)."""
    provider = PROVIDERS.get(provider_id)
    saved = (settings.get("providers") or {}).get(provider_id) or {}
    api_key = saved.get("api_key") or None
    if not api_key and provider:
        for env_key in provider.env_keys:
            value = os.getenv(env_key)
            if value:
                api_key = value
                break
    base_url = saved.get("base_url") or (provider.default_base_url if provider else None)
    return api_key, base_url


def provider_public(provider_id: str, settings: dict[str, Any]) -> dict[str, Any]:
    provider = PROVIDERS[provider_id]
    saved = (settings.get("providers") or {}).get(provider_id) or {}
    api_key, base_url = provider_credentials(provider_id, settings)
    source = "settings" if saved.get("api_key") else ("env" if api_key else None)
    configured = bool(api_key) or not provider.requires_key
    return {
        "id": provider.id,
        "name": provider.name,
        "kind": provider.kind,
        "configured": configured,
        "requires_key": provider.requires_key,
        "key_hint": mask_secret(api_key),
        "key_source": source,
        "base_url": base_url,
        "hint": provider.hint,
    }


def _codex_specs(codex_models: list[dict[str, str]]) -> list[ModelSpec]:
    specs = []
    for item in codex_models:
        model_id = item.get("id")
        if not model_id:
            continue
        specs.append(
            ModelSpec(
                id=f"codex/{model_id}",
                name=item.get("name") or model_id,
                provider=CODEX,
                codex_model=model_id,
                description="Codex agent with workspace tools",
            )
        )
    return specs


def custom_public(entry: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": entry.get("id"),
        "name": entry.get("name") or entry.get("model"),
        "model": entry.get("model"),
        "provider": entry.get("provider") or "custom",
        "api_base": entry.get("api_base"),
        "key_hint": mask_secret(entry.get("api_key")),
        "has_api_key": bool(entry.get("api_key")),
    }


def all_models(
    settings: dict[str, Any],
    codex_models: list[dict[str, str]],
    codex_ready: bool,
) -> list[dict[str, Any]]:
    """Build the public model list used by the picker and settings screen."""
    models: list[dict[str, Any]] = []
    for spec in [*_codex_specs(codex_models), *STATIC_MODELS]:
        provider = PROVIDERS[spec.provider]
        api_key, _ = provider_credentials(spec.provider, settings)
        if spec.provider == CODEX:
            available = codex_ready
            reason = None if available else "Sign in to Codex in Settings"
        else:
            available = bool(api_key) or not provider.requires_key
            reason = None if available else f"Connect {provider.name} in Settings"
        models.append(
            {
                "id": spec.id,
                "name": spec.name,
                "provider": spec.provider,
                "provider_name": provider.name,
                "engine": provider.kind,
                "available": available,
                "reason": reason,
                "description": spec.description,
                "custom": False,
            }
        )

    for entry in settings.get("custom_models") or []:
        provider_id = entry.get("provider") or "custom"
        provider = PROVIDERS.get(provider_id, PROVIDERS["custom"])
        api_key, _ = provider_credentials(provider_id, settings)
        available = bool(entry.get("api_key") or api_key) or not provider.requires_key
        models.append(
            {
                "id": entry.get("id"),
                "name": entry.get("name") or entry.get("model"),
                "provider": provider_id,
                "provider_name": provider.name,
                "engine": "litellm",
                "available": available,
                "reason": None if available else f"Connect {provider.name} in Settings",
                "description": entry.get("model") or "",
                "custom": True,
            }
        )

    seen: set[str] = set()
    unique = []
    for model in models:
        if not model["id"] or model["id"] in seen:
            continue
        seen.add(model["id"])
        unique.append(model)
    return unique


def default_model_id(settings: dict[str, Any], models: list[dict[str, Any]]) -> str | None:
    configured = settings.get("default_model")
    ids = {model["id"] for model in models}
    if configured and configured in ids:
        return configured
    # Prefer Codex when signed in, then a configured cloud provider, then a
    # local server, and finally fall back to Codex so the UI guides sign-in.
    available = [model for model in models if model["available"]]
    for model in available:
        if model["provider"] == CODEX:
            return model["id"]
    for model in available:
        if model["provider"] not in ("ollama", "lmstudio"):
            return model["id"]
    codex_models = [model for model in models if model["provider"] == CODEX]
    if codex_models:
        return codex_models[0]["id"]
    if available:
        return available[0]["id"]
    return models[0]["id"] if models else None


def resolve_model(model_id: str | None, settings: dict[str, Any], fallback: str | None = None) -> ResolvedModel:
    """Resolve a model id from the catalog, custom models or a raw provider/model."""
    target = model_id or fallback
    if not target:
        raise ValueError("No model selected.")

    if target.startswith("custom/"):
        for entry in settings.get("custom_models") or []:
            if entry.get("id") != target:
                continue
            provider_id = entry.get("provider") or "custom"
            provider = PROVIDERS.get(provider_id, PROVIDERS["custom"])
            api_key, base_url = provider_credentials(provider_id, settings)
            return ResolvedModel(
                id=target,
                name=entry.get("name") or entry.get("model") or target,
                provider=provider_id,
                provider_name=provider.name,
                engine="litellm",
                model=entry.get("model") or "",
                api_key=entry.get("api_key") or api_key,
                base_url=entry.get("api_base") or base_url,
            )
        raise ValueError(f"Unknown custom model: {target}")

    spec = STATIC_BY_ID.get(target)
    if spec is not None:
        provider = PROVIDERS[spec.provider]
        if provider.kind == CODEX:
            return ResolvedModel(
                id=spec.id, name=spec.name, provider=provider.id, provider_name=provider.name,
                engine="codex", model=spec.codex_model or "",
            )
        api_key, base_url = provider_credentials(provider.id, settings)
        return ResolvedModel(
            id=spec.id, name=spec.name, provider=provider.id, provider_name=provider.name,
            engine="litellm", model=spec.litellm_model or target,
            api_key=api_key, base_url=base_url,
        )

    # Raw ids: `codex/<model>` or any LiteLLM model string `provider/model`.
    provider_id, _, rest = target.partition("/")
    if provider_id == CODEX:
        return ResolvedModel(
            id=target, name=rest or target, provider=CODEX, provider_name="Codex",
            engine="codex", model=rest,
        )
    if provider_id in PROVIDERS:
        provider = PROVIDERS[provider_id]
        api_key, base_url = provider_credentials(provider_id, settings)
        return ResolvedModel(
            id=target, name=rest or target, provider=provider_id, provider_name=provider.name,
            engine="litellm", model=target, api_key=api_key, base_url=base_url,
        )

    raise ValueError(f"Unknown model: {target}. Add it as a custom model in Settings.")
