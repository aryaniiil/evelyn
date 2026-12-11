"""Model catalog and provider resolution for Evelyn.

Every model is executed by the ``openai_codex`` SDK. Native ``codex/*`` models
use the Codex login; every BYOK provider is reached through the managed local
OpenCodex gateway (``evelyn/opencodex_gateway.py`` running
``vendor/opencodex``), which exposes one OpenAI-compatible ``/v1`` endpoint
for all of its registered model ids. LiteLLM is used here only as a static
catalog of provider and model ids.
"""

from __future__ import annotations

import os
from pathlib import Path
from dataclasses import dataclass, field
from typing import Any
from urllib.parse import quote

from .settings import mask_secret

CODEX = "codex"

# Publishable key for the Logo.dev CDN. Safe to use in client code; Evelyn
# renders provider logos through img.logo.dev with a dark, greyscale theme.
LOGO_DEV_KEY = os.getenv("LOGO_DEV_PUBLISHABLE_KEY", "pk_d1HGe2OmQMSZ3X5uajTNjA")
LOGO_DIR = Path(__file__).resolve().parent / "static" / "providers"


def logo_filename(provider_id: str) -> str:
    """Safe, stable filename for a provider logo."""
    import re

    return re.sub(r"[^A-Za-z0-9_-]", "_", provider_id) + ".png"


def logo_url(provider_id: str) -> str:
    """Logos are bundled and served by the API, so no runtime CDN call."""
    return f"/api/providers/{quote(provider_id, safe='')}/logo"


def remote_logo_url(domain: str | None, name: str) -> str:
    """Source URL used by scripts/download_provider_logos.py."""
    identifier = domain or f"name/{quote(name, safe='')}"
    return (
        f"https://img.logo.dev/{identifier}?token={LOGO_DEV_KEY}"
        "&format=png&size=96&trimpad=8"
    )


@dataclass(frozen=True)
class Provider:
    id: str
    name: str
    kind: str  # "codex" or "litellm"
    env_keys: tuple[str, ...] = ()
    default_base_url: str | None = None
    requires_key: bool = True
    hint: str = ""
    logo_domain: str | None = None


# Deliberately small starting set. Codex remains the agentic SDK runtime, and
# `custom` covers local OpenAI-compatible endpoints; everything else is out
# until it is explicitly added here.
PROVIDERS: dict[str, Provider] = {
    "openai": Provider("openai", "OpenAI", "litellm", ("OPENAI_API_KEY",),
                       "https://api.openai.com/v1", logo_domain="openai.com"),
    "anthropic": Provider("anthropic", "Anthropic", "litellm", ("ANTHROPIC_API_KEY",),
                          "https://api.anthropic.com/v1", logo_domain="anthropic.com"),
    "gemini": Provider("gemini", "Google Gemini", "litellm", ("GEMINI_API_KEY",),
                       "https://generativelanguage.googleapis.com/v1beta/openai", logo_domain="google.com"),
    "openrouter": Provider("openrouter", "OpenRouter", "litellm", ("OPENROUTER_API_KEY",),
                           "https://openrouter.ai/api/v1", logo_domain="openrouter.ai"),
    "deepseek": Provider("deepseek", "DeepSeek", "litellm", ("DEEPSEEK_API_KEY",),
                         "https://api.deepseek.com/v1", logo_domain="deepseek.com"),
    "xai": Provider("xai", "xAI (Grok)", "litellm", ("XAI_API_KEY",),
                    "https://api.x.ai/v1", logo_domain="x.ai"),
    "groq": Provider("groq", "Groq", "litellm", ("GROQ_API_KEY",),
                     "https://api.groq.com/openai/v1", logo_domain="groq.com"),
    "together": Provider("together", "Together AI", "litellm", ("TOGETHER_API_KEY",),
                         "https://api.together.xyz/v1", logo_domain="together.ai"),
    "fireworks_ai": Provider("fireworks_ai", "Fireworks AI", "litellm", ("FIREWORKS_API_KEY",),
                             "https://api.fireworks.ai/inference/v1", logo_domain="fireworks.ai"),
    "cerebras": Provider("cerebras", "Cerebras", "litellm", ("CEREBRAS_API_KEY",),
                         "https://api.cerebras.ai/v1", logo_domain="cerebras.net"),
    "mistral": Provider("mistral", "Mistral AI", "litellm", ("MISTRAL_API_KEY",),
                        "https://api.mistral.ai/v1", logo_domain="mistral.ai"),
    "dashscope": Provider("dashscope", "Alibaba Qwen (DashScope)", "litellm", ("DASHSCOPE_API_KEY",),
                          "https://dashscope-intl.aliyuncs.com/compatible-mode/v1", logo_domain="aliyun.com"),
    "moonshot": Provider("moonshot", "Moonshot AI (Kimi)", "litellm", ("MOONSHOT_API_KEY",),
                         "https://api.moonshot.ai/v1", logo_domain="moonshot.cn"),
    "zai": Provider("zai", "Zhipu AI (Z.ai)", "litellm", ("ZAI_API_KEY",),
                    "https://api.z.ai/api/paas/v4", logo_domain="z.ai"),
    "huggingface": Provider("huggingface", "Hugging Face Router", "litellm", ("HF_TOKEN",),
                            "https://router.huggingface.co/v1", logo_domain="huggingface.co"),
    "custom": Provider(
        "custom", "Custom / OpenAI-compatible", "litellm", ("CUSTOM_API_KEY",),
        hint="Any OpenAI-compatible endpoint: set its base URL and the exact model id it serves.",
    ),
}


# Captured before LiteLLM's full provider list is added below. These curated
# entries (plus ``custom``) are shown first in the model picker and settings.
PRIORITY_PROVIDER_IDS = frozenset(PROVIDERS)

# Evelyn provider id -> provider key registered in the OpenCodex gateway.
# ``openai`` and ``anthropic`` need aliases: opencodex claims those exact ids
# for its ChatGPT-OAuth pool and Claude-OAuth instance rows, which would
# ignore a BYOK apiKey (verified against vendor/opencodex v2.100.0).
GATEWAY_PROVIDER_KEYS: dict[str, str] = {
    "openai": "openai-api",
    "anthropic": "anthropic-key",
}


def gateway_provider_key(provider_id: str) -> str:
    """Provider key under which this Evelyn provider is registered in OpenCodex."""
    return GATEWAY_PROVIDER_KEYS.get(provider_id, provider_id)


def encode_gateway_model(native_model_id: str) -> str:
    """Encode a native model id for a Codex-facing routed slug.

    OpenCodex slugs are ``<provider>/<id>`` with inner slashes dashed out
    (its slug codec decodes them back against the provider's known ids).
    """
    return native_model_id.replace("/", "-")


def gateway_model_id(provider_id: str, native_model_id: str) -> str:
    """Routed model id sent to Codex for a BYOK turn: ``<gateway provider>/<native>``."""
    return f"{gateway_provider_key(provider_id)}/{encode_gateway_model(native_model_id)}"


def custom_gateway_provider_key(entry: dict[str, Any]) -> str:
    """OpenCodex provider key for one custom-model entry (one row per entry)."""
    import re

    raw = str(entry.get("id") or "custom")
    key = re.sub(r"[^A-Za-z0-9_-]", "-", raw).strip("-")
    return key or "custom-entry"


def custom_native_model(entry: dict[str, Any]) -> str:
    """Upstream model id for a custom entry, without a redundant ``custom/`` prefix."""
    model = str(entry.get("model") or "").strip()
    provider_id = str(entry.get("provider") or "custom")
    if provider_id in ("custom", "openai_like") and model.startswith(f"{provider_id}/"):
        model = model.split("/", 1)[1]
    return model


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
    # Google Gemini (2.5 series is retired for new users)
    _m("gemini", "gemini-3.6-flash", "Gemini 3.6 Flash"),
    _m("gemini", "gemini-3.5-flash", "Gemini 3.5 Flash"),
    _m("gemini", "gemini-3.5-flash-lite", "Gemini 3.5 Flash Lite"),
    _m("gemini", "gemini-3.1-pro-preview", "Gemini 3.1 Pro"),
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
    # Together AI (LiteLLM prefix is together_ai)
    ModelSpec("together/deepseek-r1", "DeepSeek R1 (Together)", "together",
              litellm_model="together_ai/deepseek-r1"),
    # Fireworks AI
    ModelSpec("fireworks_ai/accounts/fireworks/models/llama-v3p1-70b-instruct",
              "Llama 3.1 70B (Fireworks)", "fireworks_ai",
              litellm_model="fireworks_ai/accounts/fireworks/models/llama-v3p1-70b-instruct"),
    # Cerebras
    _m("cerebras", "llama-3.3-70b", "Llama 3.3 70B (Cerebras)"),
    _m("cerebras", "qwen-3-32b", "Qwen 3 32B (Cerebras)"),
    # Alibaba Qwen
    _m("dashscope", "qwen3-max", "Qwen3 Max"),
    _m("dashscope", "qwen-plus-latest", "Qwen Plus"),
    # Moonshot
    _m("moonshot", "kimi-k2.7-code", "Kimi K2.7 Code"),
    _m("moonshot", "moonshot-v1-128k", "Moonshot v1 128K"),
    # Z.ai
    _m("zai", "glm-5-code", "GLM-5 Code"),
    _m("zai", "glm-4.5-flash", "GLM-4.5 Flash"),
    # Hugging Face Router
    ModelSpec("huggingface/meta-llama/Llama-3.3-70B-Instruct",
              "Llama 3.3 70B (HF Router)", "huggingface",
              litellm_model="huggingface/meta-llama/Llama-3.3-70B-Instruct"),
]

STATIC_BY_ID = {spec.id: spec for spec in STATIC_MODELS}

# Every LiteLLM provider is configurable. These maps only refine the ones we
# can label precisely; anything else falls back to a generated name and key.
_LOGO_DOMAINS = {
    "azure": "azure.microsoft.com", "bedrock": "aws.amazon.com",
    "amazon_nova": "aws.amazon.com", "vertex_ai": "cloud.google.com",
    "google": "google.com", "huggingface": "huggingface.co",
    "cohere": "cohere.com", "replicate": "replicate.com",
    "fireworks_ai": "fireworks.ai", "sambanova": "sambanova.ai",
    "cerebras": "cerebras.net", "deepinfra": "deepinfra.com",
    "novita": "novita.ai", "databricks": "databricks.com",
    "vercel_ai_gateway": "vercel.com", "nvidia_nim": "nvidia.com",
    "cloudflare": "cloudflare.com", "ai21": "ai21.com",
    "baseten": "baseten.co", "moonshot": "moonshot.ai",
    "fal_ai": "fal.ai", "anyscale": "anyscale.com",
    "voyage": "voyageai.com", "elevenlabs": "elevenlabs.io",
    "runwayml": "runwayml.com", "mistral": "mistral.ai",
    "xai": "x.ai", "deepseek": "deepseek.com", "groq": "groq.com",
    "ollama": "ollama.com", "lm_studio": "lmstudio.ai",
    "openrouter": "openrouter.ai", "together_ai": "together.ai",
    "perplexity": "perplexity.ai", "snowflake": "snowflake.com",
    "watsonx": "ibm.com", "github": "github.com", "poe": "poe.com",
    "meta": "meta.com", "nscale": "nscale.com", "nebius": "nebius.ai",
    "hyperbolic": "hyperbolic.xyz", "friendliai": "friendli.ai",
    "minimax": "minimaxi.com", "zai": "z.ai", "dashscope": "aliyun.com",
    "qwencloud": "aliyun.com", "modelscope": "modelscope.cn",
}
_DISPLAY_NAMES = {
    "xai": "xAI", "zai": "Z.ai", "ai21": "AI21 Labs", "nvidia_nim": "NVIDIA NIM",
    "huggingface": "Hugging Face", "openrouter": "OpenRouter", "together_ai": "Together AI",
    "fireworks_ai": "Fireworks AI", "vercel_ai_gateway": "Vercel AI Gateway",
    "anthropic_text": "Anthropic Text", "azure_ai": "Azure AI", "lm_studio": "LM Studio",
    "custom_openai": "Custom OpenAI-compatible", "hosted_vllm": "Hosted vLLM",
    "github_copilot": "GitHub Copilot", "meta_llama": "Meta Llama", "amazon_nova": "Amazon Nova",
}
_ENV_KEYS = {
    "azure": ("AZURE_API_KEY",), "bedrock": ("AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY"),
    "vertex_ai": ("GOOGLE_APPLICATION_CREDENTIALS", "GEMINI_API_KEY"),
    "huggingface": ("HF_TOKEN", "HUGGINGFACE_API_KEY"), "cohere": ("COHERE_API_KEY",),
    "replicate": ("REPLICATE_API_KEY",), "fireworks_ai": ("FIREWORKS_API_KEY",),
    "sambanova": ("SAMBANOVA_API_KEY",), "cerebras": ("CEREBRAS_API_KEY",),
    "github": ("GITHUB_TOKEN",), "vercel_ai_gateway": ("VERCEL_AI_GATEWAY_API_KEY",),
    "litellm_proxy": ("LITELLM_MASTER_KEY",),
}
_LOCAL_PROVIDERS = {
    "ollama_chat", "lm_studio", "vllm", "hosted_vllm", "custom_openai",
    "openai_like", "aiohttp_openai", "litellm_proxy", "docker_model_runner",
    "lemonade", "llamafile", "xinference",
}
_LITELLM_ALIASES = {
    "together": "together_ai", "lmstudio": "lm_studio", "xai": "xai",
    "gemini": "gemini", "openai": "openai", "anthropic": "anthropic",
}
_EXCLUDED_PROVIDERS = {"aiohttp_openai"}
_litellm_catalog: tuple[list[str], list[str]] | None = None


def litellm_catalog() -> tuple[list[str], list[str]]:
    """LiteLLM's provider ids and model ids, loaded once on demand."""
    global _litellm_catalog
    if _litellm_catalog is None:
        try:
            import litellm

            providers = [getattr(item, "value", str(item)) for item in litellm.provider_list]
            models = list(litellm.model_list)
        except Exception:
            providers, models = [], []
        _litellm_catalog = (providers, models)
    return _litellm_catalog


def _extend_providers() -> None:
    """Make every provider known to LiteLLM configurable from the UI."""
    provider_ids, _ = litellm_catalog()
    for raw in provider_ids:
        if not raw or raw in PROVIDERS or raw == CODEX or raw in _EXCLUDED_PROVIDERS:
            continue
        name = _DISPLAY_NAMES.get(raw, raw.replace("_", " ").replace("-", " ").title())
        env_keys = _ENV_KEYS.get(raw, (f"{raw.upper().replace('-', '_')}_API_KEY",))
        PROVIDERS[raw] = Provider(
            id=raw,
            name=name,
            kind="litellm",
            env_keys=env_keys,
            requires_key=raw not in _LOCAL_PROVIDERS,
            hint=f"LiteLLM provider `{raw}`. Add its key or endpoint to enable models.",
            logo_domain=_LOGO_DOMAINS.get(raw),
        )


# Make every provider known to LiteLLM discoverable in the UI. The curated
# entries above remain first via PRIORITY_PROVIDER_IDS.
_extend_providers()


def models_for_provider(provider_id: str) -> list[ModelSpec]:
    """Curated + LiteLLM registry models for one configured provider."""
    prefix = _LITELLM_ALIASES.get(provider_id, provider_id)
    specs: list[ModelSpec] = [spec for spec in STATIC_MODELS if spec.provider == provider_id]
    seen = {spec.litellm_model for spec in specs}
    _, registry = litellm_catalog()
    for full in registry:
        if not full.startswith(f"{prefix}/"):
            continue
        if full in seen:
            continue
        tail = full[len(prefix) + 1:]
        if "/" in tail:  # keep nested ids intact, just shorten the label
            continue
        if any(ch.isdigit() for ch in tail) and len(tail) > 28:
            continue
        seen.add(full)
        specs.append(ModelSpec(full, tail, provider_id, litellm_model=full))
        if len(specs) >= 40:
            break
    return specs


# Only providers where LiteLLM's resolved base needs an OpenAI-compatible fix
# for the /models listing (or returns None because it uses a custom client).
def litellm_base_url(provider_id: str) -> str | None:
    """Base URL for the provider, resolved from our catalog then LiteLLM."""
    provider = PROVIDERS.get(provider_id)
    if provider and provider.default_base_url:
        return provider.default_base_url
    specs = models_for_provider(provider_id)
    if not specs:
        return None
    model = specs[0].litellm_model or specs[0].id
    try:
        import litellm

        url = litellm.get_api_base(model, {})
    except Exception:
        url = None
    if not url:
        return None
    if url.endswith(":generateContent") or "/models/" in url:
        return "https://generativelanguage.googleapis.com/v1beta/openai"
    clean = url.rstrip("/")
    if clean.endswith("/v1") or "localhost" in clean or "127.0.0.1" in clean:
        return clean
    return f"{clean}/v1"


def fetch_provider_models(
    provider_id: str, api_key: str | None = None, base_url: str | None = None
) -> dict[str, Any]:
    """Fetch model ids live from LiteLLM's provider endpoint, else the registry."""
    specs = models_for_provider(provider_id)
    result = [{"id": spec.id, "name": spec.name} for spec in specs]
    source = "registry"
    derived = litellm_base_url(provider_id)
    url = base_url or derived
    if url and api_key:
        try:
            import httpx

            headers = (
                {"x-api-key": api_key, "anthropic-version": "2023-06-01"}
                if provider_id.startswith("anthropic") else {"Authorization": f"Bearer {api_key}"}
            )
            with httpx.Client(timeout=8, follow_redirects=True) as client:
                response = client.get(f"{url.rstrip('/')}/models", headers=headers)
                if response.status_code == 200:
                    live = [
                        {"id": item["id"], "name": item["id"]}
                        for item in (response.json().get("data") or [])
                        if isinstance(item, dict) and item.get("id")
                    ]
                    if live:
                        result, source = live[:120], "live"
        except Exception:
            pass
    return {"models": result, "source": source, "api_base": derived}


@dataclass
class ResolvedModel:
    id: str
    name: str
    provider: str
    provider_name: str
    engine: str  # "codex" (native login) or "litellm" (BYOK via OpenCodex gateway)
    model: str  # Codex model id, or routed gateway slug `<provider>/<native>`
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


def runtime_base_url(provider: Provider, settings: dict[str, Any]) -> str | None:
    """Base URL to register with the local OpenCodex gateway, if explicit.

    Official providers ship with adapter-native default endpoints in the
    gateway, so only a base URL the user actually configured is forwarded
    (as the provider's ``baseUrl`` in ``$OPENCODEX_HOME/config.json``). The
    Codex client never sees this value.
    """
    saved = (settings.get("providers") or {}).get(provider.id) or {}
    if saved.get("base_url"):
        return saved["base_url"]
    if provider.id == "custom":
        return provider.default_base_url
    return None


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
        "logo_url": logo_url(provider_id),
        "has_logo": (LOGO_DIR / logo_filename(provider_id)).is_file(),
        "api_base": base_url or litellm_base_url(provider_id),
        "model_count": len(models_for_provider(provider_id)),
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
    """Build the public model list used by the picker and settings screen.

    Individual models are only exposed for providers that are already set up,
    so the picker stays a clean provider list until a key/local server exists.
    """
    models: list[dict[str, Any]] = []
    for provider_id, provider in PROVIDERS.items():
        api_key, _ = provider_credentials(provider_id, settings)
        available = codex_ready if provider.kind == CODEX else (bool(api_key) or not provider.requires_key)
        if not available:
            continue
        specs = _codex_specs(codex_models) if provider_id == CODEX else models_for_provider(provider_id)
        selected = (settings.get("model_selection") or {}).get(provider_id)
        if isinstance(selected, list) and selected:
            specs = [spec for spec in specs if spec.id in selected]
        for spec in specs:
            models.append(
                {
                    "id": spec.id,
                    "name": spec.name,
                    "provider": provider_id,
                    "provider_name": provider.name,
                    "engine": provider.kind,
                    "available": True,
                    "reason": None,
                    "description": spec.description,
                    "custom": False,
                }
            )

    for entry in settings.get("custom_models") or []:
        provider_id = entry.get("provider") or "custom"
        provider = PROVIDERS.get(provider_id, PROVIDERS["custom"])
        api_key, _ = provider_credentials(provider_id, settings)
        available = bool(entry.get("api_key") or api_key) or not provider.requires_key
        if not available:
            continue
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
    # No engine gets a privileged position in the picker: providers are listed
    # alphabetically, with custom models mixed in by their provider name.
    unique.sort(key=lambda model: (model["provider_name"].lower(), model["name"].lower()))
    return unique


def default_model_id(settings: dict[str, Any], models: list[dict[str, Any]]) -> str | None:
    configured = settings.get("default_model")
    ids = {model["id"] for model in models}
    if configured and configured in ids:
        return configured
    # No engine is privileged. Pick the first ready model in the neutral,
    # alphabetically sorted catalog, or leave the choice to the user.
    for model in models:
        if model["available"]:
            return model["id"]
    return None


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
            native = custom_native_model(entry)
            return ResolvedModel(
                id=target,
                name=entry.get("name") or entry.get("model") or target,
                provider=provider_id,
                provider_name=provider.name,
                engine="litellm",
                # Routed slug registered by OpenCodexGateway.write_config().
                model=f"{custom_gateway_provider_key(entry)}/{encode_gateway_model(native)}",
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
        api_key, _ = provider_credentials(provider.id, settings)
        native = spec.id.split("/", 1)[1] if "/" in spec.id else spec.id
        return ResolvedModel(
            id=spec.id, name=spec.name, provider=provider.id, provider_name=provider.name,
            engine="litellm", model=gateway_model_id(provider.id, native),
            api_key=api_key, base_url=runtime_base_url(provider, settings),
        )

    # Raw ids: `codex/<model>` or any `provider/model` string.
    provider_id, _, rest = target.partition("/")
    if provider_id == CODEX:
        return ResolvedModel(
            id=target, name=rest or target, provider=CODEX, provider_name="Codex",
            engine="codex", model=rest,
        )
    if provider_id in PROVIDERS:
        provider = PROVIDERS[provider_id]
        api_key, _ = provider_credentials(provider_id, settings)
        return ResolvedModel(
            id=target, name=rest or target, provider=provider_id, provider_name=provider.name,
            engine="litellm", model=gateway_model_id(provider_id, rest) if rest else target,
            api_key=api_key, base_url=runtime_base_url(provider, settings),
        )

    raise ValueError(f"Unknown model: {target}. Add it as a custom model in Settings.")
