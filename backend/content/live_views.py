"""DB-free content views — chapter info & questions generated live by Ollama."""

from django.conf import settings
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from ai_tutor.llama_client import generate_text, _parse_json_payload, generate_quiz_questions
from ai_tutor.ollama_cache import cache_get, cache_set

from .ollama_blocks import blocks_from_llama_payload


def _generate_info_blocks(
    *,
    class_num: int,
    board: str,
    subject: str,
    chapter: str,
    chapter_num: str,
) -> list[dict]:
    """Full study material — 6+ detailed blocks (quality over speed)."""
    prompt = f"""Create study material for this chapter:
- Class {class_num} ({board}) — write ONLY for Class {class_num} students
- Subject: {subject}
- Chapter {chapter_num}: {chapter}

All content must match Class {class_num} level. Do not include topics from higher classes.

Return JSON array of content blocks. Each block:
- content_type: one of ["explanation", "formula", "definition", "example", "summary", "key_point"]
- title: string (max 120 chars)
- body: markdown-friendly study text (detailed, accurate)
- order: integer starting at 1

The FIRST block must be a syllabus overview: name the chapter, class, board, subject.
List 5-7 concrete subtopics. Include learning objectives and exam tips.

Include at least ONE formula block and ONE definition block.
Create at least 6 blocks total.
Return ONLY valid JSON array."""

    max_tokens = getattr(settings, "OLLAMA_INFO_MAX_TOKENS", 4000)
    info_timeout = getattr(settings, "OLLAMA_INFO_TIMEOUT_SEC", 180)

    text = generate_text(
        prompt,
        system_instruction=(
            f"You write curriculum-aligned Indian school study content for Class {class_num} ({board}). "
            "Reply with a JSON array `[...]` of blocks, not one single object."
        ),
        temperature=0.45,
        max_output_tokens=max_tokens,
        json_mode=True,
        timeout=info_timeout,
    )
    if not text:
        return []
    try:
        parsed = _parse_json_payload(text)
        return blocks_from_llama_payload(parsed)
    except Exception:
        return []


@api_view(["GET"])
@permission_classes([AllowAny])
def live_chapter_info(request):
    """Generate content blocks for a chapter entirely from Ollama. No DB."""
    try:
        class_num = int(request.query_params.get("class_num", 10))
    except (TypeError, ValueError):
        class_num = 10
    board = request.query_params.get("board", "CBSE")
    subject = request.query_params.get("subject", "")
    chapter = request.query_params.get("chapter", "")
    chapter_num = request.query_params.get("chapter_num", "1")

    if not subject or not chapter:
        return Response({"error": "subject and chapter are required."}, status=400)

    cache_key = f"info:{class_num}:{board}:{subject}:{chapter_num}:{chapter}"
    if request.query_params.get("refresh") != "1":
        cached = cache_get(cache_key)
        if isinstance(cached, list) and cached:
            return Response(cached)

    blocks = _generate_info_blocks(
        class_num=class_num,
        board=board,
        subject=subject,
        chapter=chapter,
        chapter_num=chapter_num,
    )

    from_ollama = bool(blocks)
    if not from_ollama:
        blocks = [
            {
                "content_type": "explanation",
                "title": f"{chapter}: overview",
                "body": (
                    f"**{chapter}** — Class {class_num} · {board} · {subject}\n\n"
                    "Could not generate notes yet. Check Ollama is running and try again."
                ),
                "order": 1,
            }
        ]

    result = []
    for idx, block in enumerate(blocks):
        result.append({
            "id": idx + 1,
            "content_type": str(block.get("content_type", "explanation")),
            "title": str(block.get("title", f"{chapter} — notes"))[:200],
            "body": str(block.get("body", "")),
            "order": int(block.get("order", idx + 1)),
        })

    if from_ollama and result:
        cache_set(cache_key, result)

    return Response(result)


@api_view(["GET"])
@permission_classes([AllowAny])
def live_chapter_questions(request):
    """Generate questions for a chapter entirely from Ollama. No DB."""
    try:
        class_num = int(request.query_params.get("class_num", 10))
    except (TypeError, ValueError):
        class_num = 10
    board = request.query_params.get("board", "CBSE")
    subject = request.query_params.get("subject", "")
    chapter = request.query_params.get("chapter", "")
    q_type = request.query_params.get("question_type", "mcq")
    num = int(request.query_params.get("num", 5))

    if not subject or not chapter:
        return Response({"error": "subject and chapter are required."}, status=400)

    q_cache_key = f"q:{class_num}:{board}:{subject}:{chapter}:{q_type}:{num}"
    cached_q = cache_get(q_cache_key)
    if isinstance(cached_q, list) and cached_q:
        return Response(cached_q)

    topic = f"{chapter} ({subject}, Class {class_num} {board})"
    questions = generate_quiz_questions(
        grade=class_num,
        board=board,
        topic=topic,
        question_type=q_type or "mcq",
        num_questions=min(num, 8),
        difficulty="medium",
    )

    result = []
    for idx, q in enumerate(questions or []):
        result.append({
            "id": idx + 1,
            "text": getattr(q, "text", ""),
            "question_type": getattr(q, "question_type", "mcq"),
            "difficulty": getattr(q, "difficulty", "medium"),
            "options": getattr(q, "options", []),
            "correct_answer": getattr(q, "correct_answer", ""),
            "explanation": getattr(q, "explanation", ""),
            "xp_reward": 15,
            "is_ai_generated": True,
        })

    if result:
        cache_set(q_cache_key, result)

    return Response(result)