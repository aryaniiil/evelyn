"""Managed local OpenCodex gateway for BYOK model providers.

Codex remains the single agent runtime: it supplies tools, sandbox, streaming,
reasoning and thread naming. Every non-Codex model is reached through one
OpenAI-compatible ``/v1`` endpoint served by the vendored OpenCodex proxy
(``vendor/opencodex``, run with Bun) that Evelyn owns. The proxy runs in an
isolated ``OPENCODEX_HOME`` on an ephemeral loopback port, so launching it
never touches the user's global ``~/.codex/config.toml`` (its own Codex home
is isolated too and catalog sync is disabled).

Config compilation is automatic: Evelyn's settings/env credentials are mapped
onto OpenCodex provider rows (adapter + baseUrl + apiKey + models), and
``reload()`` rewrites ``config.json`` then asks the running proxy to adopt it
via ``POST /__evelyn/reload`` — no proxy restart, no ``ocx init`` wizard.
"""

from __future__ import annotations

import ipaddress
import json
import os
import secrets
import shutil
import socket
import subprocess
import sys
import threading
import time
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

import httpx

from .models import (
    CODEX,
    PRIORITY_PROVIDER_IDS,
    PROVIDERS,
    custom_gateway_provider_key,
    custom_native_model,
    gateway_provider_key,
    models_for_provider,
    provider_credentials,
    runtime_base_url,
)
from .settings import load_settings

VENDOR_DIR = Path(__file__).resolve().parent.parent / "vendor" / "opencodex"
ENTRY_POINT = VENDOR_DIR / "src" / "cli" / "index.ts"

# Evelyn provider id -> (opencodex adapter, default baseUrl). Verified against
# vendor/opencodex v2.100.0 provider registry + adapter registry. Providers
# not listed here use the OpenAI-compatible chat adapter at Evelyn's default
# base URL. ``openai``/``anthropic`` also get gateway key aliases (see
# models.GATEWAY_PROVIDER_KEYS) because opencodex claims those ids for its
# OAuth pools.
_ADAPTERS: dict[str, tuple[str, str]] = {
    "openai": ("openai-responses", "https://api.openai.com/v1"),
    "anthropic": ("anthropic", "https://api.anthropic.com"),
    "gemini": ("google", "https://generativelanguage.googleapis.com"),
    "deepseek": ("openai-chat", "https://api.deepseek.com"),
    "zai": ("openai-responses", "https://api.z.ai"),
    "xai": ("openai-chat", "https://api.x.ai/v1"),
    "opencode-go": ("openai-chat", "https://opencode.ai/inference/go/v1"),
}
_STDERR_LIMIT = 8000


def _free_port() -> int:
    """Ask the OS for an unused loopback port."""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind(("127.0.0.1", 0))
        return int(sock.getsockname()[1])


def _is_private_base_url(base_url: str | None) -> bool:
    """True for loopback/private/link-local hosts (need allowPrivateNetwork)."""
    if not base_url:
        return False
    host = (urlparse(base_url).hostname or "").strip().lower()
    if host in ("localhost", "") or host.endswith(".localhost"):
        return True
    try:
        return ipaddress.ip_address(host).is_private or ipaddress.ip_address(host).is_loopback
    except ValueError:
        return False


def _normalize_base_url(provider_id: str, base_url: str) -> str:
    """Align an explicit base URL with the adapter's expected shape."""
    clean = base_url.rstrip("/")
    if provider_id == "anthropic" and clean.endswith("/v1"):
        clean = clean[: -len("/v1")]
    elif provider_id == "gemini":
        for suffix in ("/v1beta/openai", "/v1beta", "/v1"):
            if clean.endswith(suffix):
                clean = clean[: -len(suffix)]
                break
    return clean


def _bun_executable() -> str:
    """Prefer the vendored bun package, fall back to PATH."""
    bundled = VENDOR_DIR / "node_modules" / "bun" / "bin" / ("bun.exe" if sys.platform == "win32" else "bun")
    if bundled.is_file():
        return str(bundled)
    found = shutil.which("bun")
    if found:
        return found
    return "bun"


class OpenCodexGateway:
    """Own the isolated OpenCodex proxy subprocess and its generated config."""

    def __init__(self, config_dir: str | Path) -> None:
        self.config_dir = Path(config_dir)
        self.opencodex_home = self.config_dir / "opencodex"
        self.codex_home = self.opencodex_home / "codex-home"
        self.config_path = self.opencodex_home / "config.json"
        self.port = _free_port()
        # Loopback admission needs no token, but Codex's env_key must be
        # non-empty and OpenCodex accepts OPENCODEX_API_AUTH_TOKEN as the
        # data-plane credential on non-loopback binds.
        self.gateway_key = f"sk-evelyn-{secrets.token_hex(16)}"
        self.base_url = f"http://127.0.0.1:{self.port}/v1"
        self.root_url = f"http://127.0.0.1:{self.port}"
        self._process: subprocess.Popen[bytes] | None = None
        self._stderr_tail = ""
        self._stderr_thread: threading.Thread | None = None

    # ------------------------------------------------------------------ config
    def _provider_rows(self, settings: dict[str, Any]) -> tuple[dict[str, Any], str]:
        providers: dict[str, Any] = {}
        default_key = "openai-api"

        def row_for(provider_id: str, api_key: str | None, explicit_base: str | None,
                    models: list[str]) -> dict[str, Any] | None:
            adapter, default_base = _ADAPTERS.get(
                provider_id, ("openai-chat", PROVIDERS[provider_id].default_base_url or "")
            )
            base_url = _normalize_base_url(provider_id, explicit_base or default_base)
            if not base_url:
                return None  # opencodex requires a non-empty baseUrl per provider
            row: dict[str, Any] = {
                "adapter": adapter,
                "baseUrl": base_url,
                "liveModels": False,
                "models": models,
            }
            if models:
                row["defaultModel"] = models[0]
            if api_key:
                row["apiKey"] = api_key
            if _is_private_base_url(base_url):
                row["allowPrivateNetwork"] = True
            return row

        for provider_id, provider in PROVIDERS.items():
            if provider_id == CODEX:
                continue
            api_key, _saved = provider_credentials(provider_id, settings)
            saved = (settings.get("providers") or {}).get(provider_id) or {}
            configured = bool(api_key) or not provider.requires_key or bool(saved.get("base_url"))
            if provider_id not in PRIORITY_PROVIDER_IDS and not configured:
                continue
            key = gateway_provider_key(provider_id)
            natives: list[str] = []
            for spec in models_for_provider(provider_id):
                native = spec.id.split("/", 1)[1] if "/" in spec.id else spec.id
                if native not in natives:
                    natives.append(native)
            row = row_for(provider_id, api_key, runtime_base_url(provider, settings), natives)
            if row is not None:
                providers[key] = row

        for entry in settings.get("custom_models") or []:
            native = custom_native_model(entry)
            if not native:
                continue
            provider_id = str(entry.get("provider") or "custom")
            provider = PROVIDERS.get(provider_id) or PROVIDERS["custom"]
            saved_key, saved_base = provider_credentials(provider_id, settings)
            key = custom_gateway_provider_key(entry)
            row = row_for(
                provider_id,
                str(entry.get("api_key") or saved_key or "") or None,
                str(entry.get("api_base") or "") or runtime_base_url(provider, settings) or saved_base,
                [native],
            )
            if row is not None:
                providers[key] = row

        default_model = str(settings.get("default_model") or "")
        for entry in settings.get("custom_models") or []:
            if default_model == entry.get("id"):
                candidate = custom_gateway_provider_key(entry)
                if candidate in providers:
                    default_key = candidate
                break
        else:
            for provider_id, provider in PROVIDERS.items():
                if provider_id == CODEX:
                    continue
                key = gateway_provider_key(provider_id)
                if default_model.startswith(f"{provider_id}/") and key in providers:
                    default_key = key
                    break
        if default_key not in providers and providers:
            default_key = next(iter(providers))
        return providers, default_key

    def write_config(self, settings: dict[str, Any]) -> Path:
        """Write ``$OPENCODEX_HOME/config.json`` from Evelyn settings/env."""
        self.opencodex_home.mkdir(parents=True, exist_ok=True)
        self.codex_home.mkdir(parents=True, exist_ok=True)
        providers, default_key = self._provider_rows(settings)
        payload = {
            "port": self.port,
            "hostname": "127.0.0.1",
            # Isolated embedded use: never sync a catalog into (or otherwise
            # rewrite) the user's global ~/.codex/config.toml.
            "codexAutoStart": False,
            "codexShimAutoRestore": False,
            "providers": providers,
            "defaultProvider": default_key,
        }
        text = json.dumps(payload, indent=2, ensure_ascii=False)
        tmp = self.config_path.with_suffix(".json.tmp")
        tmp.write_text(text, encoding="utf-8")
        os.replace(tmp, self.config_path)
        return self.config_path

    # ----------------------------------------------------------------- process
    @property
    def running(self) -> bool:
        return self._process is not None and self._process.poll() is None

    def _drain_stderr(self, process: subprocess.Popen[bytes]) -> None:
        """Keep a bounded tail of stderr so startup failures are diagnosable."""
        try:
            assert process.stderr is not None
            for line in process.stderr:
                text = line.decode("utf-8", errors="replace")
                self._stderr_tail = (self._stderr_tail + text)[-_STDERR_LIMIT:]
        except Exception:
            pass

    def _wait_for_port(self, timeout: float = 5.0) -> None:
        """Give the OS a moment to release the port after a restart."""
        deadline = time.monotonic() + timeout
        while True:
            with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
                sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
                try:
                    sock.bind(("127.0.0.1", self.port))
                    return
                except OSError:
                    if time.monotonic() >= deadline:
                        return  # let the child report a bind failure instead
                    time.sleep(0.1)

    def start(self, settings: dict[str, Any] | None = None) -> None:
        """Start the proxy and wait until ``GET /healthz`` responds with 200."""
        if self.running:
            return
        # Always regenerate: a config left by a previous process may carry a
        # different port/keys than this gateway instance owns.
        self.write_config(settings if settings is not None else load_settings())
        self._wait_for_port()
        if not ENTRY_POINT.is_file():
            raise RuntimeError(f"OpenCodex entry point not found: {ENTRY_POINT}")
        command = [_bun_executable(), "run", str(ENTRY_POINT), "start", "--port", str(self.port)]
        flags = getattr(subprocess, "CREATE_NO_WINDOW", 0) if sys.platform == "win32" else 0
        child_env = {
            **os.environ,
            "OPENCODEX_HOME": str(self.opencodex_home),
            "CODEX_HOME": str(self.codex_home),
            "OPENCODEX_API_AUTH_TOKEN": self.gateway_key,
            "OCX_TELEMETRY": "0",
        }
        self._stderr_tail = ""
        self._process = subprocess.Popen(
            command,
            cwd=str(VENDOR_DIR),
            stdout=subprocess.DEVNULL,
            stderr=subprocess.PIPE,
            creationflags=flags,
            env=child_env,
        )
        self._stderr_thread = threading.Thread(
            target=self._drain_stderr, args=(self._process,),
            name="opencodex-gateway-stderr", daemon=True,
        )
        self._stderr_thread.start()

        deadline = time.monotonic() + 60
        last_error = "no response"
        while time.monotonic() < deadline:
            returncode = self._process.poll()
            if returncode is not None:
                detail = self._stderr_tail.strip() or "<no stderr>"
                self._process = None
                raise RuntimeError(
                    f"OpenCodex gateway exited early (code {returncode}): {detail}"
                )
            try:
                response = httpx.get(
                    f"{self.root_url}/healthz",
                    headers={"Authorization": f"Bearer {self.gateway_key}"},
                    timeout=3.0,
                )
                if response.status_code == 200:
                    return
                last_error = f"HTTP {response.status_code}: {response.text[:200]}"
            except Exception as exc:
                last_error = str(exc)
            time.sleep(0.25)
        detail = self._stderr_tail.strip() or "<no stderr>"
        self.stop()
        raise RuntimeError(
            f"OpenCodex gateway did not become ready within 60s: {last_error}; stderr: {detail}"
        )

    def stop(self) -> None:
        """Terminate the proxy; safe to call repeatedly."""
        process = self._process
        self._process = None
        if process is None:
            return
        if process.poll() is None:
            process.terminate()
            try:
                process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait(timeout=5)
        if process.stderr is not None:
            try:
                process.stderr.close()
            except Exception:
                pass

    def reload(self, settings: dict[str, Any]) -> None:
        """Rewrite config and hot-reload in place; restart on the same port as fallback."""
        self.write_config(settings)
        if self._process is None:
            return
        try:
            response = httpx.post(
                f"{self.root_url}/__evelyn/reload",
                headers={"Authorization": f"Bearer {self.gateway_key}"},
                timeout=15.0,
            )
            if response.status_code == 200:
                return
        except Exception:
            pass
        self.stop()
        self.start(settings)
