"""Local Evelyn settings: model providers, keys and UI preferences.

Settings live outside the repository (``~/.evelyn/settings.json`` by default)
so credentials never end up in Git. Environment variables are still honoured
and take effect when nothing is saved in the settings file.
"""

from __future__ import annotations

import json
import os
import threading
from pathlib import Path
from typing import Any

CONFIG_DIR = Path(os.getenv("EVELYN_CONFIG_DIR", Path.home() / ".evelyn"))
SETTINGS_FILE = CONFIG_DIR / "settings.json"

_LOCK = threading.Lock()

DEFAULT_SETTINGS: dict[str, Any] = {
    "default_model": None,
    "default_workspace": None,
    "model_selection": {},
    "profile_name": "Clara Vance",
    "providers": {},
    "custom_models": [],
}


def load_dotenv(path: str | Path | None = None) -> None:
    """Minimal ``.env`` loader so the app works without extra dependencies.

    Existing environment variables always win over values from the file.
    """
    candidates = [Path(path)] if path else [Path.cwd() / ".env", Path(__file__).resolve().parent / ".env"]
    for candidate in candidates:
        if not candidate.is_file():
            continue
        for raw_line in candidate.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            key = key.strip()
            value = value.strip().strip('"').strip("'")
            if key and key not in os.environ:
                os.environ[key] = value


def _read_file() -> dict[str, Any]:
    if not SETTINGS_FILE.is_file():
        return {}
    try:
        data = json.loads(SETTINGS_FILE.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}
    return data if isinstance(data, dict) else {}


def load_settings() -> dict[str, Any]:
    """Return the merged settings dictionary."""
    data = dict(DEFAULT_SETTINGS)
    stored = _read_file()
    for key, value in stored.items():
        data[key] = value
    data["providers"] = dict(data.get("providers") or {})
    data["custom_models"] = list(data.get("custom_models") or [])
    return data


def save_settings(settings: dict[str, Any]) -> None:
    """Persist settings atomically, creating the config directory if needed."""
    with _LOCK:
        CONFIG_DIR.mkdir(parents=True, exist_ok=True)
        payload = json.dumps(settings, indent=2, ensure_ascii=False)
        tmp = SETTINGS_FILE.with_suffix(".json.tmp")
        tmp.write_text(payload, encoding="utf-8")
        os.replace(tmp, SETTINGS_FILE)


def update_settings(**changes: Any) -> dict[str, Any]:
    settings = load_settings()
    settings.update(changes)
    save_settings(settings)
    return settings


def mask_secret(secret: str | None) -> str | None:
    """Return a display-safe version of an API key."""
    if not secret:
        return None
    if len(secret) <= 8:
        return "•" * len(secret)
    return f"{secret[:4]}…{secret[-4:]}"
