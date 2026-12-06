"""In-process TTL cache for successful Ollama chapter-info responses."""

from __future__ import annotations

import time
from threading import Lock

_DEFAULT_TTL = 60 * 60 * 24
_store: dict[str, tuple[float, object]] = {}
_lock = Lock()


def cache_get(key: str):
    with _lock:
        row = _store.get(key)
        if not row:
            return None
        expires_at, value = row
        if time.time() > expires_at:
            del _store[key]
            return None
        return value


def cache_set(key: str, value: object, ttl: int = _DEFAULT_TTL) -> None:
    with _lock:
        _store[key] = (time.time() + ttl, value)