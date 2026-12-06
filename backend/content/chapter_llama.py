"""Generate curriculum chapter titles and chapter study content via local Llama."""

from __future__ import annotations

import logging
import urllib.parse
from typing import Any

from ai_tutor.llama_client import (
    _clean_question_text,
    _parse_json_payload,
    generate_text,
    resolve_mcq_correct_answer,
)

logger = logging.getLogger(__name__)

MIN_PER_TAB = 5

VALID_BLOCK_TYPES = {
    "explanation",
    "diagram",
    "definition",
    "formula",
    "example",
    "summary",
    "key_point",
}

VALID_RESOURCE_TYPES = {
    "pdf",
    "animation",
    "worksheet",
    "website",
    "book",
    "video",
}

QUESTION_TYPES = {"mcq", "fill_blank", "assertion_reason", "hots", "numerical", "true_false"}


def _clip(value: str, max_len: int) -> str:
    value = (value or "").strip()
    if len(value) <= max_len:
        return value
    return value[: max_len - 1].rstrip() + "…"


def _search_url(query: str) -> str:
    return f"https://www.google.com/search?q={urllib.parse.quote(_clip(query, 120))}"


def _chapter_context(chapter) -> dict[str, Any]:
    subject = chapter.subject
    cb = subject.class_board
    return {
        "subject_name": subject.name,
        "class_name": cb.class_level.name,
        "class_num": cb.class_level.number,
        "board_name": cb.board.name,
        "chapter_title": chapter.title,
        "chapter_number": chapter.chapter_number,
    }


def generate_subject_chapter_titles(
    *,
    subject_name: str,
    board_name: str,
    class_num: int,
    count: int,
    stream_hint: str = "",
) -> list[str]:
    """Ask Llama for official-style chapter titles for a subject."""
    count = max(1, min(int(count), 20))
    stream_line = f" Stream: {stream_hint}." if stream_hint else ""

    if class_num <= 5:
        age_hint = (
            f"These students are {class_num + 5}–{class_num + 6} years old (primary school). "
            "Only include age-appropriate topics like numbers, shapes, measurement, "
            "fractions, decimals, EVS, stories. NEVER include senior topics like "
            "sets, trigonometry, calculus, complex numbers, permutations, or binomial theorem."
        )
    elif class_num <= 8:
        age_hint = (
            f"These students are in middle school (Class {class_num}). "
            "Include topics like integers, fractions, algebra introduction, geometry basics, "
            "data handling, mensuration. Do NOT include Class 11–12 topics like sets theory, "
            "trigonometric functions, mathematical induction, complex numbers, or calculus."
        )
    elif class_num <= 10:
        age_hint = (
            f"These students are in secondary school (Class {class_num}). "
            "Include board-exam topics like polynomials, coordinate geometry, triangles, "
            "circles, statistics, probability, and introduction to trigonometry for Class 10. "
            "Do NOT include Class 11–12 topics like sets, relations & functions, "
            "mathematical induction, complex numbers, permutations, or limits & derivatives."
        )
    else:
        age_hint = f"Senior secondary (Class {class_num}). Follow NCERT/board syllabus order."

    prompt = f"""You are listing chapters for CLASS {class_num} students — not any other class.

Subject: {subject_name}
Board: {board_name}
Class: {class_num}
{age_hint}
{stream_line}

List exactly {count} chapter or unit titles that are actually taught in Class {class_num} {board_name} {subject_name}.
Order them in official syllabus order.
Return JSON only: {{"chapters": ["title one", "title two", ...]}}
Rules:
- Concise real syllabus-style names (no "Chapter 1:" prefixes)
- Exactly {count} strings
- ONLY topics from the Class {class_num} syllabus — nothing from higher or lower classes
- English only"""

    text = generate_text(
        prompt,
        system_instruction=(
            f"You are an Indian school curriculum expert for Class {class_num} ({board_name} board). "
            f"You must ONLY list topics from the official Class {class_num} syllabus. "
            "Reply with valid JSON only."
        ),
        temperature=0.3,
        max_output_tokens=2048,
        json_mode=True,
    )
    if not text:
        return []
    payload = _parse_json_payload(text)
    if isinstance(payload, dict):
        titles = payload.get("chapters") or payload.get("titles") or []
    elif isinstance(payload, list):
        titles = payload
    else:
        return []
    cleaned = [_clip(str(t), 200) for t in titles if str(t).strip()]
    return cleaned[:count]


def generate_chapter_seed_payload(chapter, *, minimum: int = MIN_PER_TAB) -> dict[str, list[dict[str, Any]]]:
    """Generate content blocks, resources, and practice questions for one chapter."""
    ctx = _chapter_context(chapter)
    minimum = max(3, minimum)
    cls = ctx["class_num"]
    prompt = f"""Create study material for this chapter:
- Class {cls} ({ctx["board_name"]}) — write ONLY for Class {cls} students
- Subject: {ctx["subject_name"]}
- Chapter {ctx["chapter_number"]}: {ctx["chapter_title"]}

All content, examples, and questions must match the difficulty and syllabus of Class {cls} ({ctx["board_name"]}). Do not include topics from higher classes.

Return JSON with three keys:
1. "content_blocks": at least {minimum} items for the Information tab
2. "resources": at least {minimum} learning resource suggestions
3. "important_questions": at least {minimum} exam-style questions (mix types)

Each content_block:
- content_type: one of {sorted(VALID_BLOCK_TYPES)}
- title: string (max 120 chars)
- body: markdown-friendly study text (detailed, accurate for Indian boards)
- order: integer starting at 1

The FIRST content_block must be a rich "syllabus overview" (not generic marketing text):
- Name the chapter, class, board, and subject in the opening line.
- List 5–7 concrete subtopics from the real NCERT/syllabus for this chapter.
- Include a markdown section **Important formulas (must know):** with at least 4 numbered formulas/equations for science and maths chapters (symbols defined, units noted).
- Include learning objectives, 1–2 exam tips, and how this chapter links to the next unit.
- Avoid vague phrases like "core topic" or "examiners repeat every year" without specifics.

Include at least ONE separate content_block with content_type "formula" titled "Important formulas — <chapter>" listing the same key relations with when-to-use notes.

Each resource:
- resource_type: one of {sorted(VALID_RESOURCE_TYPES)}
- title, description (short)
- url: use a real public URL when you know it (ncert.nic.in, wikipedia.org, khanacademy.org, youtube.com) OR a google search URL like https://www.google.com/search?q=encoded+query
- icon: single emoji
- order: integer

Each important_question:
- question_type: mcq | fill_blank | assertion_reason | hots | numerical
- difficulty: easy | medium | hard
- text: clear question (no board/class prefixes)
- options: array of 4 strings for mcq, else []
- correct_answer: 0-based index for mcq OR answer string
- explanation: brief
- xp_reward: 10-25

Be accurate for {ctx["board_name"]} Class {ctx["class_num"]} {ctx["subject_name"]}.
Return ONLY valid JSON."""

    text = generate_text(
        prompt,
        system_instruction="You write curriculum-aligned Indian school study content. JSON only, factually careful.",
        temperature=0.45,
        max_output_tokens=6000,
        json_mode=True,
    )
    if not text:
        return {"content_blocks": [], "resources": [], "important_questions": []}

    try:
        payload = _parse_json_payload(text)
    except Exception:
        logger.exception("Llama chapter JSON parse failed for chapter %s", chapter.id)
        return {"content_blocks": [], "resources": [], "important_questions": []}

    if not isinstance(payload, dict):
        return {"content_blocks": [], "resources": [], "important_questions": []}

    return {
        "content_blocks": _normalize_blocks(payload.get("content_blocks") or [], ctx),
        "resources": _normalize_resources(payload.get("resources") or [], ctx),
        "important_questions": _normalize_questions(payload.get("important_questions") or []),
    }


def _normalize_blocks(rows: list, ctx: dict[str, Any]) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    for index, row in enumerate(rows):
        if not isinstance(row, dict):
            continue
        content_type = str(row.get("content_type") or "explanation").lower()
        if content_type not in VALID_BLOCK_TYPES:
            content_type = "explanation"
        body = str(row.get("body") or "").strip()
        if not body:
            continue
        out.append(
            {
                "content_type": content_type,
                "title": _clip(str(row.get("title") or f"{ctx['chapter_title']} — notes"), 200),
                "body": body,
                "order": int(row.get("order") or index + 1),
            }
        )
    return out


def _normalize_resources(rows: list, ctx: dict[str, Any]) -> list[dict[str, Any]]:
    query = f"{ctx['board_name']} Class {ctx['class_num']} {ctx['subject_name']} {ctx['chapter_title']}"
    out: list[dict[str, Any]] = []
    for index, row in enumerate(rows):
        if not isinstance(row, dict):
            continue
        resource_type = str(row.get("resource_type") or "website").lower()
        if resource_type not in VALID_RESOURCE_TYPES:
            resource_type = "website"
        url = str(row.get("url") or "").strip()
        if not url.startswith("http"):
            url = _search_url(query + " " + str(row.get("title") or "notes"))
        out.append(
            {
                "resource_type": resource_type,
                "title": _clip(str(row.get("title") or "Study resource"), 200),
                "description": _clip(str(row.get("description") or ""), 2000),
                "url": _clip(url, 500),
                "icon": _clip(str(row.get("icon") or "📄"), 10) or "📄",
                "order": int(row.get("order") or index + 1),
            }
        )
    return out


def _normalize_questions(rows: list) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    for row in rows:
        if not isinstance(row, dict):
            continue
        q_type = str(row.get("question_type") or "mcq").lower()
        if q_type not in QUESTION_TYPES:
            q_type = "mcq"
        options = row.get("options") or []
        if not isinstance(options, list):
            options = []
        options = [str(o).strip() for o in options if str(o).strip()]
        text = _clean_question_text(row.get("text", ""))
        if not text:
            continue
        raw_correct = row.get("correct_answer", "")
        correct = resolve_mcq_correct_answer(options, raw_correct) if q_type == "mcq" else str(raw_correct).strip()
        if not correct:
            continue
        difficulty = str(row.get("difficulty") or "medium").lower()
        if difficulty not in ("easy", "medium", "hard"):
            difficulty = "medium"
        try:
            xp = int(row.get("xp_reward") or 15)
        except (TypeError, ValueError):
            xp = 15
        out.append(
            {
                "question_type": q_type,
                "difficulty": difficulty,
                "text": text,
                "options": options,
                "correct_answer": correct,
                "explanation": str(row.get("explanation") or ""),
                "xp_reward": max(5, min(xp, 50)),
            }
        )
    return out