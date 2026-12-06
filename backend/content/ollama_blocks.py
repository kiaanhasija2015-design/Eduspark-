"""Normalize Ollama JSON into content block dicts (3B models often return one object, not an array)."""

from __future__ import annotations

from typing import Any


def blocks_from_llama_payload(parsed: Any) -> list[dict[str, Any]]:
    if isinstance(parsed, list):
        return _valid_blocks(parsed)

    if not isinstance(parsed, dict):
        return []

    inner = parsed.get("content_blocks") or parsed.get("blocks")
    if isinstance(inner, list):
        return _valid_blocks(inner)

    body = str(parsed.get("body") or "").strip()
    title = str(parsed.get("title") or "").strip()
    if body or title:
        order = parsed.get("order")
        if not isinstance(order, int):
            order = 1
        ctype = str(parsed.get("content_type") or "explanation").lower()
        if ctype in ("syllabus", "mathematics", "science"):
            ctype = "explanation"
        return [
            {
                "content_type": ctype,
                "title": title or "Chapter notes",
                "body": body,
                "order": order,
            }
        ]

    return []


def _valid_blocks(rows: list) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    for idx, row in enumerate(rows):
        if not isinstance(row, dict):
            continue
        body = str(row.get("body") or "").strip()
        title = str(row.get("title") or "").strip()
        if not body and not title:
            continue
        order = row.get("order")
        if not isinstance(order, int):
            order = idx + 1
        out.append({
            "content_type": str(row.get("content_type") or "explanation"),
            "title": title or f"Notes {idx + 1}",
            "body": body,
            "order": order,
        })
    return out