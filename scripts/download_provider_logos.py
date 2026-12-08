"""Bundle provider logos locally from Logo.dev.

Run after updating the provider catalog:
    python scripts/download_provider_logos.py

Images are stored in evelyn/static/providers and served by the local API at
/api/providers/{id}/logo, so the UI never depends on the CDN at runtime.
"""

from __future__ import annotations

import sys
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from evelyn.models import LOGO_DIR, PROVIDERS, logo_filename, remote_logo_url  # noqa: E402


def download(provider_id: str) -> tuple[str, str]:
    provider = PROVIDERS[provider_id]
    path = LOGO_DIR / logo_filename(provider_id)
    if path.is_file() and path.stat().st_size > 0:
        return provider_id, "cached"
    try:
        request = urllib.request.Request(
            remote_logo_url(provider.logo_domain, provider.name),
            headers={"User-Agent": "Evelyn/0.2 (provider logo bundler)"},
        )
        with urllib.request.urlopen(request, timeout=25) as response:
            data = response.read()
        if not data.startswith(b"\x89PNG"):
            return provider_id, "not-png"
        path.write_bytes(data)
        return provider_id, "ok"
    except (urllib.error.URLError, OSError) as exc:
        return provider_id, f"skip: {type(exc).__name__}"


def main() -> None:
    LOGO_DIR.mkdir(parents=True, exist_ok=True)
    results: dict[str, int] = {}
    with ThreadPoolExecutor(max_workers=12) as pool:
        futures = [pool.submit(download, provider_id) for provider_id in PROVIDERS]
        for future in as_completed(futures):
            _, status = future.result()
            key = status.split(":")[0]
            results[key] = results.get(key, 0) + 1
    print(f"logos in {LOGO_DIR}: {len(list(LOGO_DIR.glob('*.png')))}")
    for key, count in sorted(results.items()):
        print(f"  {key}: {count}")


if __name__ == "__main__":
    main()
