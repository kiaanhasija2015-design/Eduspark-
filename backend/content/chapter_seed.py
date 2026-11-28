"""
Build Information, Sources, and Important Questions per curriculum chapter.
Uses Wikipedia REST API plus board/class-aware templates (no API key required).
"""

from __future__ import annotations

import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any

from django.db import transaction

from content.models import ContentBlock, Resource
from curriculum.models import Chapter
from quiz.models import Question

WIKI_USER_AGENT = "EduSparkCurriculumBot/1.0 (+https://localhost; education)"
MIN_PER_TAB = 5


def _clip(value: str, max_len: int) -> str:
    value = (value or "").strip()
    if len(value) <= max_len:
        return value
    return value[: max_len - 1].rstrip() + "…"


def _http_json(url: str, timeout: float = 10.0) -> dict[str, Any] | None:
    req = urllib.request.Request(url, headers={"User-Agent": WIKI_USER_AGENT})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError, json.JSONDecodeError, ValueError):
        return None


def _wiki_slug_candidates(chapter_title: str) -> list[str]:
    base = re.split(r"[–—\-|:]", chapter_title)[0].strip()
    base = re.sub(r"\s+", " ", base)
    words = base.split()
    candidates = [base.replace(" ", "_")]
    if len(words) > 4:
        candidates.append("_".join(words[:4]))
    if len(words) > 2:
        candidates.append("_".join(words[-3:]))
    seen: set[str] = set()
    out: list[str] = []
    for c in candidates:
        key = c.lower()
        if key not in seen:
            seen.add(key)
            out.append(c)
    return out


def fetch_wikipedia_summary(chapter_title: str) -> dict[str, Any] | None:
    for slug in _wiki_slug_candidates(chapter_title):
        encoded = urllib.parse.quote(slug, safe="/")
        data = _http_json(f"https://en.wikipedia.org/api/rest_v1/page/summary/{encoded}")
        if data and data.get("extract"):
            return data
        time.sleep(0.15)
    return None


def _context_lines(chapter: Chapter) -> tuple[str, str, str, int]:
    subject = chapter.subject
    cb = subject.class_board
    class_name = cb.class_level.name
    board_name = cb.board.name
    class_num = cb.class_level.number
    return subject.name, class_name, board_name, class_num


def _search_url(provider: str, query: str) -> str:
    q = urllib.parse.quote(_clip(query, 120))
    if provider == "google":
        return f"https://www.google.com/search?q={q}"
    if provider == "youtube":
        return f"https://www.youtube.com/results?search_query={q}"
    if provider == "khan":
        return f"https://www.khanacademy.org/search?page_search_query={q}"
    if provider == "ncert":
        return f"https://ncert.nic.in/textbook.php?{q}"
    return f"https://www.google.com/search?q={q}"


def build_content_blocks(chapter: Chapter, wiki: dict[str, Any] | None) -> list[dict[str, Any]]:
    subject_name, class_name, board_name, class_num = _context_lines(chapter)
    title = chapter.title
    wiki_extract = (wiki or {}).get("extract") or ""
    wiki_desc = (wiki or {}).get("description") or title

    intro = wiki_extract[:1200] if wiki_extract else (
        f"{title} is a core topic in {subject_name} for {class_name} ({board_name}). "
        f"Study definitions, worked examples, and exam-style problems aligned with the official syllabus."
    )

    blocks = [
        {
            "content_type": "explanation",
            "title": _clip(f"Overview: {title}", 200),
            "body": (
                f"Class {class_num} · {board_name} · {subject_name}\n\n"
                f"{intro}\n\n"
                f"Chapter {chapter.chapter_number} focuses on concepts examiners repeat every year. "
                f"Read this section before moving to sources and practice questions."
            ),
            "order": 1,
        },
        {
            "content_type": "definition",
            "title": _clip(f"Key ideas in {title}", 200),
            "body": (
                f"• Scope: What students must know under «{title}» for {board_name}.\n"
                f"• Skills: Recall definitions, apply formulas, and justify steps in long answers.\n"
                f"• Context: {wiki_desc}\n"
                f"• Link: Connect this chapter to earlier {subject_name} units and future board papers."
            ),
            "order": 2,
        },
        {
            "content_type": "formula" if subject_name.lower() in ("mathematics", "maths", "physics", "chemistry") else "key_point",
            "title": _clip(f"High-yield facts · {title}", 200),
            "body": (
                f"Memorise standard results and notation used in {title}.\n"
                f"• Write given data, formula, substitution, and final answer with units (if any).\n"
                f"• For proofs, state what you assume and what you must show.\n"
                f"• Check {{board_name}} sample papers for marking scheme keywords.\n"
                f"(Board: {board_name}, Class: {class_name})"
            ).replace("{board_name}", board_name),
            "order": 3,
        },
        {
            "content_type": "example",
            "title": _clip(f"Worked approach · {title}", 200),
            "body": (
                f"Example (exam style):\n"
                f"1. Read the question twice and underline command words (prove, calculate, explain).\n"
                f"2. List known formulas or theorems from {title}.\n"
                f"3. Show complete working — partial marks are awarded in {board_name}.\n"
                f"4. Conclude in one line and verify the answer when possible."
            ),
            "order": 4,
        },
        {
            "content_type": "summary",
            "title": _clip(f"Quick recap · Chapter {chapter.chapter_number}", 200),
            "body": (
                f"Before you mark Information as done:\n"
                f"✓ Can you define the main terms in {title}?\n"
                f"✓ Can you solve at least one standard problem without notes?\n"
                f"✓ Did you note 3 points likely to appear as short answers?\n"
                f"Estimated study time: {chapter.estimated_time_minutes} minutes."
            ),
            "order": 5,
        },
    ]
    return blocks


def build_resources(chapter: Chapter, wiki: dict[str, Any] | None) -> list[dict[str, Any]]:
    subject_name, class_name, board_name, class_num = _context_lines(chapter)
    title = chapter.title
    query = _clip(f"{board_name} Class {class_num} {subject_name} {title}", 120)
    wiki_url = (wiki or {}).get("content_urls", {}).get("desktop", {}).get("page") or _search_url(
        "google", f"wikipedia {title}"
    )

    def res(title: str, **kwargs):
        kwargs["title"] = _clip(title, 200)
        kwargs["url"] = _clip(kwargs.get("url", ""), 500)
        return kwargs

    return [
        res(
            f"NCERT / {board_name} textbook reference",
            resource_type="book",
            description=f"Official syllabus chapter for {title} in {subject_name} ({class_name}).",
            url="https://ncert.nic.in/textbook.php",
            icon="📚",
            order=1,
        ),
        res(
            f"Wikipedia: {title}",
            resource_type="website",
            description="Concise encyclopedia article — good for definitions and context.",
            url=wiki_url,
            icon="🌐",
            order=2,
        ),
        res(
            f"Video lessons · {title}",
            resource_type="video",
            description="Curated classroom-style explanations (search opens in a new tab).",
            url=_search_url("youtube", f"{query} explained"),
            icon="▶️",
            order=3,
        ),
        res(
            "Khan Academy topic search",
            resource_type="website",
            description="Step-by-step practice aligned with global curricula.",
            url=_search_url("khan", f"{subject_name} {title}"),
            icon="🎓",
            order=4,
        ),
        res(
            f"Notes & sample questions · {title}",
            resource_type="pdf",
            description=f"PDF notes and past-paper style questions for {board_name} Class {class_num}.",
            url=_search_url("google", f"{query} notes pdf"),
            icon="📄",
            order=5,
        ),
    ]


def build_important_questions(chapter: Chapter) -> list[dict[str, Any]]:
    subject = chapter.subject
    subject_name, class_name, board_name, _ = _context_lines(chapter)
    t = chapter.title
    base = f"[{board_name} {class_name} · {subject_name} · Ch.{chapter.chapter_number}]"

    return [
        {
            "question_type": "mcq",
            "difficulty": "medium",
            "text": f"{base} Which learning goal best matches «{t}»?",
            "options": [
                f"Master core concepts of {t}",
                "Unrelated historical dates only",
                "Only map-sketching without theory",
                "Ignore board syllabus entirely",
            ],
            "correct_answer": _clip(f"Master core concepts of {t}", 500),
            "explanation": f"«{t}» is part of the prescribed {subject_name} syllabus for {board_name}.",
            "xp_reward": 15,
        },
        {
            "question_type": "assertion_reason",
            "difficulty": "hard",
            "text": (
                f"{base} Assertion (A): Questions from «{t}» often carry step-marking in board exams.\n"
                f"Reason (R): Examiners expect clear working and correct terminology."
            ),
            "options": ["Both A and R are true and R is the correct explanation of A", "A is true but R is false", "A is false but R is true", "Both A and R are false"],
            "correct_answer": "Both A and R are true and R is the correct explanation of A",
            "explanation": "Long-answer units reward structured proofs and labelled diagrams.",
            "xp_reward": 20,
        },
        {
            "question_type": "hots",
            "difficulty": "hard",
            "text": f"{base} How would you connect «{t}» to a real-life or interdisciplinary situation? (Short answer)",
            "options": [],
            "correct_answer": f"Application of {t}",
            "explanation": "HOTS items test understanding beyond rote memory — cite one concrete example.",
            "xp_reward": 25,
        },
        {
            "question_type": "fill_blank",
            "difficulty": "easy",
            "text": f"{base} The chapter «{t}» belongs to the subject __________ for {class_name}.",
            "options": [],
            "correct_answer": subject_name,
            "explanation": f"Subject: {subject_name}; Chapter: {t}.",
            "xp_reward": 10,
        },
        {
            "question_type": "mcq",
            "difficulty": "medium",
            "text": f"{base} Before the exam, what is the best revision strategy for «{t}»?",
            "options": [
                "Solve 5 important questions and review definitions",
                "Skip the chapter entirely",
                "Only read the title once",
                "Avoid timed practice",
            ],
            "correct_answer": "Solve 5 important questions and review definitions",
            "explanation": "Active recall plus past-paper style practice improves retention.",
            "xp_reward": 15,
        },
    ]


def chapter_needs_seed(chapter: Chapter, minimum: int = MIN_PER_TAB) -> bool:
    blocks = ContentBlock.objects.filter(chapter=chapter).count()
    resources = Resource.objects.filter(chapter=chapter).count()
    questions = Question.objects.filter(chapter=chapter, is_important=True).count()
    return blocks < minimum or resources < minimum or questions < minimum


@transaction.atomic
def seed_chapter_content(chapter: Chapter, *, force: bool = False, minimum: int = MIN_PER_TAB, use_internet: bool = True) -> dict[str, int]:
    """Populate at least `minimum` items per tab for one chapter."""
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

    wiki = fetch_wikipedia_summary(chapter.title) if use_internet else None

    created_blocks = 0
    for row in build_content_blocks(chapter, wiki):
        ContentBlock.objects.create(chapter=chapter, **row)
        created_blocks += 1

    created_resources = 0
    for row in build_resources(chapter, wiki):
        Resource.objects.create(chapter=chapter, **row)
        created_resources += 1

    subject = chapter.subject
    created_questions = 0
    for row in build_important_questions(chapter):
        Question.objects.create(
            subject=subject,
            chapter=chapter,
            is_important=True,
            is_ai_generated=False,
            **row,
        )
        created_questions += 1

    return {
        "blocks": created_blocks,
        "resources": created_resources,
        "questions": created_questions,
        "skipped": 0,
    }