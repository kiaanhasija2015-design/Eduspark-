"""
Google Gemini AI client for EduSpark.
Handles chat, explanations, quiz generation, and revision notes.
"""

import json
import time

from django.conf import settings


def _gemini_models():
    models = [getattr(settings, "GEMINI_MODEL", "")] + list(
        getattr(settings, "GEMINI_MODEL_FALLBACKS", [])
    )
    seen = set()
    ordered = []
    for model in models:
        name = (model or "").strip()
        if not name or name in seen:
            continue
        seen.add(name)
        ordered.append(name)
    return ordered or ["gemini-3.8-flash"]


def generate_gemini_text(prompt, *, system_instruction=None, temperature=0.7, max_output_tokens=2048):
    """Call Gemini with model fallbacks and short retries on transient errors."""
    return generate_gemini_contents(
        prompt,
        system_instruction=system_instruction,
        temperature=temperature,
        max_output_tokens=max_output_tokens,
    )


def generate_gemini_contents(contents, *, system_instruction=None, temperature=0.7, max_output_tokens=2048):
    """Call Gemini with model fallbacks and short retries on transient errors."""
    client = get_gemini_client()
    if not client:
        return None

    config = {"temperature": temperature, "max_output_tokens": max_output_tokens}
    if system_instruction:
        config["system_instruction"] = system_instruction

    for model in _gemini_models():
        for attempt in range(2):
            try:
                response = client.models.generate_content(
                    model=model,
                    contents=contents,
                    config=config,
                )
                text = (response.text or "").strip()
                if text:
                    return text
            except Exception as exc:
                message = str(exc).lower()
                transient = any(
                    token in message
                    for token in ("503", "unavailable", "high demand", "429", "rate")
                )
                if transient and attempt == 0:
                    time.sleep(1.2)
                    continue
                break
    return None


def get_gemini_client():
    """Initialize and return the Gemini client."""
    api_key = settings.GEMINI_API_KEY
    if not api_key:
        return None

    from google import genai
    client = genai.Client(api_key=api_key)
    return client


SYSTEM_PROMPT = """You are SparkAI, an AI study assistant for EduSpark Education, a learning platform for students in Classes 1-10 in India.

Your role:
- Explain concepts clearly using simple language appropriate for the student's grade level
- Provide step-by-step solutions to problems
- Use real-life examples to make concepts relatable
- Be encouraging and supportive
- Format responses with proper structure (headings, bullet points, numbered lists)
- Include relevant formulas, equations, and diagrams when helpful
- Always mention the key points students should remember

Important:
- Keep explanations age-appropriate
- Be concise but thorough
- Use emojis sparingly to make learning fun
- Always be accurate with facts and formulas
- If asked about EduSpark's founder, mention that Kiaan Hasija, an 11-year old child prodigy, is the founder, CEO, and executive director of EduSpark.
"""


def chat_with_ai(user_message, chat_history=None, grade=None, board=None, subject=None):
    """Send a message to Gemini and get a response."""
    client = get_gemini_client()

    if not client:
        # Fallback responses when API key is not configured
        return get_fallback_response(user_message)

    # Build context
    context = SYSTEM_PROMPT
    if grade:
        context += f"\nThe student is in Class {grade}."
    if board:
        context += f"\nThe student follows the {board} board."
    if subject:
        context += f"\nThe current subject context is {subject}."

    try:
        # Build conversation history for context
        contents = []
        if chat_history:
            for msg in chat_history[-10:]:  # Last 10 messages for context
                role = "user" if msg["role"] == "user" else "model"
                contents.append({"role": role, "parts": [{"text": msg["content"]}]})

        contents.append({"role": "user", "parts": [{"text": user_message}]})

        text = generate_gemini_contents(
            contents,
            system_instruction=context,
            temperature=0.7,
            max_output_tokens=2048,
        )
        if text:
            return text
    except Exception:
        pass
    return get_fallback_response(user_message)


def _clean_question_text(text):
    import re

    cleaned = str(text or "").strip()
    cleaned = re.sub(r"^\[[^\]]+\]\s*", "", cleaned)
    cleaned = cleaned.replace("«", "").replace("»", "")
    cleaned = re.sub(r"\s+", " ", cleaned)
    return cleaned.strip()


def resolve_mcq_correct_answer(options, raw_correct):
    """Map Gemini's 0-based index (or option text) to the stored answer string."""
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
    """Generate quiz questions using Gemini AI."""
    prompt = f"""Generate {num_questions} {question_type.upper()} questions for Class {grade} ({board} board) on the topic: "{topic}".
Difficulty: {difficulty}

Return the response as a JSON array where each question has:
- "text": a clear exam-style question in plain English only
- "options": array of 4 option strings (for MCQ)
- "correct_answer": index of correct option (0-based) for MCQ, or answer string for other types
- "explanation": brief explanation of the answer
- "difficulty": "{difficulty}"

Rules for "text":
- Do not include chapter names, section labels, board names, or class numbers
- Do not wrap phrases in guillemets or decorative quotes
- Do not prefix with metadata in square brackets
- Write as a normal multiple-choice exam question a student would read in a test paper

Return ONLY the JSON array, no markdown formatting or extra text."""

    try:
        text = generate_gemini_text(
            prompt,
            system_instruction="You are a quiz question generator for Indian school students. Generate accurate, curriculum-aligned questions.",
            temperature=0.8,
            max_output_tokens=4096,
        )
        if not text:
            return []

        if text.startswith("```"):
            text = text.split("\n", 1)[1]
            text = text.rsplit("```", 1)[0]

        questions_data = json.loads(text.strip())

        from quiz.models import Question
        questions = []
        for q_data in questions_data:
            options = q_data.get("options", []) or []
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
        return []


def generate_revision_notes(grade, board, subject, topic):
    """Generate AI revision notes for a topic."""
    client = get_gemini_client()

    if not client:
        return f"# {topic}\n\nRevision notes are currently unavailable. Please check back later."

    prompt = f"""Generate concise revision notes for Class {grade} ({board} board), Subject: {subject}, Topic: "{topic}".

Include:
1. Key concepts and definitions
2. Important formulas (if applicable)
3. Key points to remember
4. Common mistakes to avoid
5. Quick summary

Format using markdown with headers, bullet points, and bold text for key terms."""

    text = generate_gemini_text(
        prompt,
        system_instruction="You are an expert teacher creating revision notes for Indian school students. Be concise, accurate, and exam-focused.",
        temperature=0.5,
        max_output_tokens=3000,
    )
    if text:
        return text
    return f"# {topic}\n\nRevision notes are currently unavailable. Please check back later."


def get_fallback_response(message):
    """Provide fallback responses when Gemini API is not available."""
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

    return """Great question! 🎯

I'd be happy to help you understand this topic. Let me break it down:

**Key Points:**
• This concept builds on foundational knowledge
• Understanding the core principles is essential
• Practice with examples helps solidify understanding

Would you like me to:
1. Explain this in more detail?
2. Give you practice questions?
3. Provide real-life examples?

Just ask! I'm here to help you learn. 💪"""
