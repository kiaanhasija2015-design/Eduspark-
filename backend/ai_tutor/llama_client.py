"""
Local Llama client for EduSpark (Ollama).

Chat, explanations, quiz questions, and revision notes all go through the
model configured as OLLAMA_MODEL (default llama3.2:3b).
"""

import json
import logging
import urllib.error
import urllib.request

from django.conf import settings

logger = logging.getLogger(__name__)


def _ollama_base_url():
    return getattr(settings, "OLLAMA_BASE_URL", "http://127.0.0.1:11434").rstrip("/")


def _ollama_model():
    return getattr(settings, "OLLAMA_MODEL", "llama3.2:3b")


def _message_text(item):
    if isinstance(item, str):
        return item
    if not isinstance(item, dict):
        return str(item)
    if isinstance(item.get("content"), str):
        return item["content"]
    parts = item.get("parts") or []
    if parts and isinstance(parts[0], dict):
        return parts[0].get("text") or ""
    if parts:
        return str(parts[0])
    return ""


def _to_ollama_messages(contents, system_instruction=None):
    messages = []
    if system_instruction:
        messages.append({"role": "system", "content": system_instruction})

    if isinstance(contents, str):
        messages.append({"role": "user", "content": contents})
        return messages

    for item in contents or []:
        role = "user"
        if isinstance(item, dict):
            raw_role = item.get("role") or "user"
            role = "assistant" if raw_role in ("model", "assistant") else "user"
        text = _message_text(item).strip()
        if text:
            messages.append({"role": role, "content": text})
    return messages


def generate_text(
    prompt,
    *,
    system_instruction=None,
    temperature=0.7,
    max_output_tokens=2048,
    json_mode=False,
    timeout=None,
    num_ctx=None,
):
    """Send one prompt to the local Llama model."""
    return generate_contents(
        prompt,
        system_instruction=system_instruction,
        temperature=temperature,
        max_output_tokens=max_output_tokens,
        json_mode=json_mode,
        timeout=timeout,
        num_ctx=num_ctx,
    )


def generate_contents(
    contents,
    *,
    system_instruction=None,
    temperature=0.7,
    max_output_tokens=2048,
    json_mode=False,
    timeout=None,
    num_ctx=None,
):
    """Call the local Ollama chat API. Returns stripped text, or None on failure."""
    messages = _to_ollama_messages(contents, system_instruction)
    if not any(message["role"] == "user" for message in messages):
        return None

    payload = {
        "model": _ollama_model(),
        "messages": messages,
        "stream": False,
        "keep_alive": getattr(settings, "OLLAMA_KEEP_ALIVE", "10m"),
        "options": {
            "temperature": temperature,
            "num_predict": max_output_tokens,
            # 3B models stall if Ollama allocates the full 128k context.
            "num_ctx": num_ctx or 4096,
        },
    }
    if json_mode:
        payload["format"] = "json"
    request = urllib.request.Request(
        f"{_ollama_base_url()}/api/chat",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    request_timeout = timeout if timeout is not None else getattr(settings, "OLLAMA_TIMEOUT_SEC", 180)
    try:
        with urllib.request.urlopen(request, timeout=request_timeout) as response:
            body = json.loads(response.read().decode("utf-8"))
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError, OSError) as exc:
        logger.warning("Local Llama request failed: %s", exc)
        return None

    text = ((body.get("message") or {}).get("content") or "").strip()
    return text or None


# Names kept so older call sites still resolve while everything runs on Llama.
generate_gemini_text = generate_text
generate_gemini_contents = generate_contents


SYSTEM_PROMPT = (
    "You are SparkAI, a concise Indian school tutor (Classes 1–12, CBSE/ICSE-style). "
    "Use short sections, bullets, and formulas when useful. Be accurate and encouraging. "
    "EduSpark founder: Kiaan Hasija. Keep answers focused; avoid long preambles."
)

_GREETINGS = frozenset(
    {
        "hi",
        "hey",
        "hello",
        "hii",
        "helo",
        "hola",
        "namaste",
        "yo",
        "sup",
        "good morning",
        "good afternoon",
        "good evening",
    }
)


def _clip_chat_text(text: str, max_len: int = 480) -> str:
    text = (text or "").strip()
    if len(text) <= max_len:
        return text
    return text[: max_len - 1].rstrip() + "…"


def _is_greeting(message: str) -> bool:
    import re

    norm = re.sub(r"[^\w\s]", "", (message or "").lower()).strip()
    if not norm or len(norm) > 40:
        return False
    if norm in _GREETINGS:
        return True
    return any(norm == g or norm.startswith(f"{g} ") for g in ("hi", "hey", "hello"))


def _greeting_response(grade=None, board=None, subject=None) -> str:
    class_line = f"Class {grade} ({board})" if grade and board else (f"Class {grade}" if grade else "your class")
    subject_line = f" Ready to dig into **{subject}**?" if subject else ""
    return (
        f"Hi! 👋 I'm SparkAI—your study buddy for **{class_line}**.{subject_line}\n\n"
        "Ask a chapter doubt, request *explain [topic]*, or paste a question. "
        "I'll keep it clear, syllabus-aligned, and exam-ready."
    )


def chat_with_ai(user_message, chat_history=None, grade=None, board=None, subject=None):
    """Send a message to the local Llama model and get a response."""
    user_message = (user_message or "").strip()
    if not user_message:
        return "Send me a question or topic and I'll help you learn."

    if _is_greeting(user_message):
        return _greeting_response(grade, board, subject)

    context = SYSTEM_PROMPT
    if grade:
        context += f" Student: Class {grade}."
    if board:
        context += f" Board: {board}."
    if subject:
        context += f" Subject focus: {subject}."

    contents = []
    if chat_history:
        for msg in chat_history[-6:]:
            role = "user" if msg["role"] == "user" else "assistant"
            contents.append({"role": role, "content": _clip_chat_text(msg["content"])})
    contents.append({"role": "user", "content": user_message})

    chat_timeout = getattr(settings, "OLLAMA_CHAT_TIMEOUT_SEC", 32)
    text = generate_contents(
        contents,
        system_instruction=context,
        temperature=0.55,
        max_output_tokens=768,
        timeout=chat_timeout,
        num_ctx=2048,
    )
    if text:
        return text
    return get_fallback_response(user_message)


def _clean_question_text(text):
    import re

    cleaned = str(text or "").strip()
    cleaned = re.sub(r"^\[[^\]]+\]\s*", "", cleaned)
    cleaned = cleaned.replace("«", "").replace("»", "")
    cleaned = re.sub(r"\s+", " ", cleaned)
    return cleaned.strip()


def _parse_json_payload(text):
    raw = (text or "").strip()
    if raw.startswith("```"):
        raw = raw.split("\n", 1)[1] if "\n" in raw else raw
        raw = raw.rsplit("```", 1)[0].strip()
    start_candidates = [index for index in (raw.find("["), raw.find("{")) if index != -1]
    if not start_candidates:
        raise json.JSONDecodeError("No JSON found", raw, 0)
    start = min(start_candidates)
    end = max(raw.rfind("]"), raw.rfind("}"))
    if end <= start:
        raise json.JSONDecodeError("Incomplete JSON", raw, start)
    return json.loads(raw[start : end + 1])


def resolve_mcq_correct_answer(options, raw_correct):
    """Map a 0-based index (or option text) to the stored answer string."""
    if not options:
        return str(raw_correct).strip()
    if isinstance(raw_correct, int):
        idx = raw_correct
    else:
        text = str(raw_correct).strip()
        if text.isdigit():
            idx = int(text)
        else:
            for option in options:
                if option.strip().lower() == text.lower():
                    return option
            return text
    if 0 <= idx < len(options):
        return options[idx]
    return str(raw_correct).strip()


def generate_quiz_questions(grade, board, topic, question_type="mcq", num_questions=5, difficulty="medium"):
    """Generate quiz questions using the local Llama model (tuned for low latency)."""
    num_questions = max(1, min(int(num_questions), 8))
    q_label = "MCQ" if question_type in ("", "mcq", "all", "any") else question_type.upper()
    # ~120 output tokens per question is enough for stem + 4 options + short explanation.
    max_tokens = max(380, min(1400, 130 * num_questions))
    quiz_timeout = getattr(settings, "OLLAMA_QUIZ_TIMEOUT_SEC", 28)

    prompt = (
        f'You are creating questions for CLASS {grade} ({board} board) students ONLY.\n'
        f'Topic: "{topic}". '
        f'Create {num_questions} {difficulty} {q_label} question(s) appropriate for Class {grade} Indian school syllabus.\n'
        f'Questions must match Class {grade} difficulty — not higher or lower classes.\n'
        "Every question must test the topic subject (e.g. Mathematics: numbers, operations, geometry; "
        "English: grammar/literature only when topic is English). "
        "Never use generic templates like 'learning goal best matches the unit' or distractors "
        "about pure grammar, historical dates, or lab equipment unless the topic is that subject.\n"
        'Return JSON only: {"questions":[{"text":"...","options":["..","..","..",".."],'
        '"correct_answer":0,"explanation":"short"}]}\n'
        "correct_answer = 0-based index. Plain exam English; no class/board/chapter labels in text."
    )

    try:
        text = generate_text(
            prompt,
            system_instruction=f"Curriculum quiz writer for Class {grade} ({board}). JSON only.",
            temperature=0.35,
            max_output_tokens=max_tokens,
            json_mode=True,
            timeout=quiz_timeout,
            num_ctx=2048,
        )
        if not text:
            return []

        questions_data = _parse_json_payload(text)
        if isinstance(questions_data, dict):
            questions_data = (
                questions_data.get("questions")
                or questions_data.get("items")
                or questions_data.get("data")
                or []
            )
        if not isinstance(questions_data, list):
            return []

        from quiz.models import Question

        questions = []
        for q_data in questions_data:
            if not isinstance(q_data, dict):
                continue
            options = q_data.get("options", []) or []
            if not isinstance(options, list):
                options = []
            options = [str(option).strip() for option in options if str(option).strip()]
            if question_type == "mcq" and len(options) < 2:
                continue
            raw_correct = q_data.get("correct_answer", "")
            correct_answer = resolve_mcq_correct_answer(options, raw_correct)
            cleaned = _clean_question_text(q_data.get("text", ""))
            if not cleaned:
                continue
            questions.append(
                Question(
                    text=cleaned,
                    question_type=question_type,
                    options=options,
                    correct_answer=correct_answer,
                    explanation=q_data.get("explanation", ""),
                    difficulty=difficulty,
                    is_ai_generated=True,
                )
            )

        return questions
    except Exception:
        logger.exception("Local Llama quiz generation failed")
        return []


def generate_revision_notes(grade, board, subject, topic):
    """Generate revision notes for a topic with the local Llama model."""
    prompt = f"""Generate concise revision notes for CLASS {grade} ({board} board) students ONLY.
Subject: {subject}. Topic: "{topic}".

All content must be appropriate for Class {grade} level — do not include topics from higher classes.

Include:
1. Key concepts and definitions (Class {grade} level)
2. Important formulas (if applicable for Class {grade})
3. Key points to remember
4. Common mistakes to avoid
5. Quick summary

Format using markdown with headers, bullet points, and bold text for key terms."""

    text = generate_text(
        prompt,
        system_instruction=f"You are an expert teacher creating revision notes for Class {grade} ({board}) Indian school students. Be concise, accurate, and exam-focused. Only cover Class {grade} syllabus.",
        temperature=0.5,
        max_output_tokens=3000,
    )
    if text:
        return text
    return f"# {topic}\n\nRevision notes are currently unavailable. Please check back later."


def get_fallback_response(message):
    """Provide fallback responses when the local model is not available."""
    lower = message.lower()

    if any(w in lower for w in ["newton", "motion", "force"]):
        return """**Newton's Three Laws of Motion:**

**1st Law (Inertia):** An object at rest stays at rest, and an object in motion stays in motion, unless acted upon by an external force.

**2nd Law (F = ma):** The force acting on an object equals its mass times acceleration.

**3rd Law (Action-Reaction):** For every action, there is an equal and opposite reaction.

💡 *Real-life example:* When you kick a football, your foot exerts a force on the ball (action), and the ball exerts an equal force back on your foot (reaction)!"""

    if any(w in lower for w in ["photo", "plant", "chloro"]):
        return """**Photosynthesis** is how plants make their own food! 🌿

**The Equation:**
6CO₂ + 6H₂O + Light Energy → C₆H₁₂O₆ + 6O₂

**Steps:**
1. Plants absorb sunlight through chlorophyll
2. They take in CO₂ from air through stomata
3. Water is absorbed through roots
4. Light energy converts these into glucose and oxygen

🌟 The oxygen we breathe comes from photosynthesis!"""

    if any(w in lower for w in ["eduspark", "founder", "kiaan", "who created", "who made"]):
        return "Kiaan Hasija, an 11-year old child prodigy, is the founder, CEO, and executive director of EduSpark."

    if any(w in lower for w in ("hi", "hey", "hello", "hii")):
        return _greeting_response()

    return (
        "I'm here to help with your syllabus. 🎯\n\n"
        "Try asking:\n"
        "• *Explain [topic]* (e.g. quadratic equations)\n"
        "• *Give 3 exam-style MCQs on [chapter]*\n"
        "• Paste a doubt or numerical\n\n"
        "If Ollama is offline, I'll still share short notes from our fallback library."
    )
