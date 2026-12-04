"""Isolated Gemini API diagnostic script (independent of FastAPI, DB, and parser)."""

import os
import sys
import time
from pathlib import Path

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from google import genai
from google.genai import types

from app.config import get_settings


def main() -> None:
    get_settings.cache_clear()
    settings = get_settings()

    env_path = Path(__file__).resolve().parent.parent / ".env"
    print(f"Expected .env path: {env_path} (exists={env_path.exists()})")
    print(f"API key configured: {'Yes' if bool(settings.GEMINI_API_KEY.strip()) else 'No'}")
    print(f"GOOGLE_API_KEY conflict in env: {'Yes' if bool(os.environ.get('GOOGLE_API_KEY')) else 'No'}")
    print(f"Configured model: {settings.GEMINI_MODEL}")

    api_key = settings.GEMINI_API_KEY.strip().strip('"').strip("'")
    if not api_key:
        print("ERROR: GEMINI_API_KEY is empty. Cannot test Gemini API.")
        sys.exit(1)

    client = genai.Client(api_key=api_key)

    print("\n--- Listing Available Flash Models ---")
    try:
        flash_models = []
        for m in client.models.list():
            name = getattr(m, "name", "") or ""
            if "flash" in name.lower():
                flash_models.append(name)
        for name in flash_models[:15]:
            print(f"  - {name}")
        if not flash_models:
            print("  (No flash models returned)")
    except Exception as exc:
        print(f"Model list failed ({type(exc).__name__}): {exc}")

    print(f"\n--- Testing generate_content with '{settings.GEMINI_MODEL}' ---")
    start = time.monotonic()
    try:
        resp = client.models.generate_content(
            model=settings.GEMINI_MODEL,
            contents="Reply with: NexaFlow AI connection successful.",
            config=types.GenerateContentConfig(temperature=0.0, max_output_tokens=50),
        )
        elapsed_ms = int((time.monotonic() - start) * 1000)
        print(f"Response ({elapsed_ms} ms): {(resp.text or '').strip()}")
    except Exception as exc:
        elapsed_ms = int((time.monotonic() - start) * 1000)
        print(f"FAILED ({elapsed_ms} ms) [{type(exc).__name__}]: {exc}")
        sys.exit(2)


if __name__ == "__main__":
    main()
