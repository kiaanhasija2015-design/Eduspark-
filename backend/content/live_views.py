"""DB-free content views — chapter info & questions generated live by Ollama."""

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from ai_tutor.llama_client import generate_text, _parse_json_payload, generate_quiz_questions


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

    text = generate_text(
        prompt,
        system_instruction=(
            f"You write curriculum-aligned Indian school study content for Class {class_num} ({board}). "
            "JSON array only."
        ),
        temperature=0.45,
        max_output_tokens=4000,
        json_mode=True,
    )

    blocks = []
    if text:
        try:
            parsed = _parse_json_payload(text)
            if isinstance(parsed, list):
                blocks = parsed
            elif isinstance(parsed, dict):
                blocks = parsed.get("content_blocks") or parsed.get("blocks") or []
        except Exception:
            pass

    if not blocks:
        blocks = [
            {
                "content_type": "explanation",
                "title": f"{chapter}: syllabus overview & objectives",
                "body": (
                    f"**{chapter}** — Class {class_num} · {board} · {subject}\n\n"
                    f"This unit covers «{chapter}» in {subject} for Class {class_num} ({board}). "
                    "Start Ollama to get detailed AI-generated study material for this chapter."
                ),
                "order": 1,
            }
        ]

    result = []
    for idx, block in enumerate(blocks):
        if not isinstance(block, dict):
            continue
        result.append({
            "id": idx + 1,
            "content_type": str(block.get("content_type", "explanation")),
            "title": str(block.get("title", f"{chapter} — notes"))[:200],
            "body": str(block.get("body", "")),
            "order": int(block.get("order", idx + 1)),
        })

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

    return Response(result)
