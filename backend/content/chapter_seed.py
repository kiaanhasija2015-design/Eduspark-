"""
Populate chapter Information, resources, and question bank via local Llama.
Results are stored in the database (same models as before).
"""

from __future__ import annotations

from django.db import transaction

from content.chapter_content_fallback import (
    build_fallback_chapter_payload,
    chapter_has_curated_brief,
    content_is_placeholder,
)
from content.chapter_llama import MIN_PER_TAB, generate_chapter_seed_payload
from content.models import ContentBlock, Resource
from curriculum.models import Chapter
from quiz.models import Question


def chapter_needs_seed(chapter: Chapter, minimum: int = MIN_PER_TAB) -> bool:
    blocks_qs = ContentBlock.objects.filter(chapter=chapter)
    resources = Resource.objects.filter(chapter=chapter).count()
    questions = Question.objects.filter(chapter=chapter, is_important=True).count()
    blocks = blocks_qs.count()
    if content_is_placeholder(list(blocks_qs.order_by("order", "id")[:6])):
        return True
    return blocks < minimum or resources < minimum or questions < minimum


def _payload_meets_minimum(payload: dict, minimum: int) -> bool:
    return (
        len(payload.get("content_blocks") or []) >= minimum
        and len(payload.get("resources") or []) >= minimum
        and len(payload.get("important_questions") or []) >= minimum
    )


def _resolve_seed_payload(chapter: Chapter, *, minimum: int, prefer_llama: bool) -> dict:
    if chapter_has_curated_brief(chapter):
        return build_fallback_chapter_payload(chapter, minimum=minimum)

    payload: dict = {"content_blocks": [], "resources": [], "important_questions": []}
    if prefer_llama:
        try:
            payload = generate_chapter_seed_payload(chapter, minimum=minimum)
        except Exception:
            payload = {"content_blocks": [], "resources": [], "important_questions": []}
        if _payload_meets_minimum(payload, minimum):
            blocks = payload.get("content_blocks") or []
            if not content_is_placeholder(blocks):
                return payload
    return build_fallback_chapter_payload(chapter, minimum=minimum)


def _persist_seed_payload(chapter: Chapter, payload: dict, *, minimum: int) -> dict[str, int]:
    subject = chapter.subject
    created_blocks = 0
    for row in payload.get("content_blocks") or []:
        ContentBlock.objects.create(chapter=chapter, **row)
        created_blocks += 1

    created_resources = 0
    for row in payload.get("resources") or []:
        Resource.objects.create(chapter=chapter, **row)
        created_resources += 1

    created_questions = 0
    for row in payload.get("important_questions") or []:
        Question.objects.create(
            subject=subject,
            chapter=chapter,
            is_important=True,
            is_ai_generated=True,
            **row,
        )
        created_questions += 1

    if (
        created_blocks < minimum
        or created_resources < minimum
        or created_questions < minimum
    ):
        raise RuntimeError(
            "Could not build enough study material for this chapter. "
            "Check chapter_content_fallback and database connectivity."
        )

    return {
        "blocks": created_blocks,
        "resources": created_resources,
        "questions": created_questions,
        "skipped": 0,
    }


@transaction.atomic
def seed_chapter_content(
    chapter: Chapter,
    *,
    force: bool = False,
    minimum: int = MIN_PER_TAB,
    use_internet: bool = True,
    prefer_llama: bool = True,
) -> dict[str, int]:
    """Fill chapter tabs. Use prefer_llama=False for fast API responses (offline fallback only)."""
    del use_internet

    if force:
        ContentBlock.objects.filter(chapter=chapter).delete()
        Resource.objects.filter(chapter=chapter).delete()
        Question.objects.filter(chapter=chapter, is_important=True).delete()
    elif not chapter_needs_seed(chapter, minimum):
        return {
            "blocks": ContentBlock.objects.filter(chapter=chapter).count(),
            "resources": Resource.objects.filter(chapter=chapter).count(),
            "questions": Question.objects.filter(chapter=chapter, is_important=True).count(),
            "skipped": 1,
        }

    payload = _resolve_seed_payload(chapter, minimum=minimum, prefer_llama=prefer_llama)
    return _persist_seed_payload(chapter, payload, minimum=minimum)


def seed_chapter_content_fast(chapter: Chapter, **kwargs) -> dict[str, int]:
    """Request-time seeding: syllabus fallback only, no Llama wait."""
    return seed_chapter_content(chapter, prefer_llama=False, **kwargs)