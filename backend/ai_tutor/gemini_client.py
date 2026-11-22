"""
Google Gemini AI client for EduSpark.
Handles chat, explanations, quiz generation, and revision notes.
"""

import json
from django.conf import settings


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

        response = client.models.generate_content(
            model="gemini-2.0-flash",
            contents=contents,
            config={
                "system_instruction": context,
                "temperature": 0.7,
                "max_output_tokens": 2048,
            },
        )

        return response.text
    except Exception as e:
        return get_fallback_response(user_message)


def generate_quiz_questions(grade, board, topic, question_type="mcq", num_questions=5, difficulty="medium"):
    """Generate quiz questions using Gemini AI."""
    client = get_gemini_client()

    if not client:
        return []

    prompt = f"""Generate {num_questions} {question_type.upper()} questions for Class {grade} ({board} board) on the topic: "{topic}".
Difficulty: {difficulty}

Return the response as a JSON array where each question has:
- "text": the question text
- "options": array of 4 option strings (for MCQ)
- "correct_answer": index of correct option (0-based) for MCQ, or answer string for other types
- "explanation": brief explanation of the answer
- "difficulty": "{difficulty}"

Return ONLY the JSON array, no markdown formatting or extra text."""

    try:
        response = client.models.generate_content(
            model="gemini-2.0-flash",
            contents=prompt,
            config={
                "system_instruction": "You are a quiz question generator for Indian school students. Generate accurate, curriculum-aligned questions.",
                "temperature": 0.8,
                "max_output_tokens": 4096,
            },
        )

        # Parse JSON from response
        text = response.text.strip()
        # Remove markdown code blocks if present
        if text.startswith("```"):
            text = text.split("\n", 1)[1]
            text = text.rsplit("```", 1)[0]

        questions_data = json.loads(text)

        # Create Question objects (not saved to DB here, returned for use)
        from quiz.models import Question
        questions = []
        for q_data in questions_data:
            q = Question(
                text=q_data.get("text", ""),
                question_type=question_type,
                options=q_data.get("options", []),
                correct_answer=str(q_data.get("correct_answer", "")),
                explanation=q_data.get("explanation", ""),
                difficulty=difficulty,
                is_ai_generated=True,
            )
            questions.append(q)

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

    try:
        response = client.models.generate_content(
            model="gemini-2.0-flash",
            contents=prompt,
            config={
                "system_instruction": "You are an expert teacher creating revision notes for Indian school students. Be concise, accurate, and exam-focused.",
                "temperature": 0.5,
                "max_output_tokens": 3000,
            },
        )
        return response.text
    except Exception:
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

    return f"""Great question! 🎯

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
