"""Local MCQ fallback when Gemini or the question bank cannot fill a daily challenge."""

from quiz.models import Question


def build_fallback_daily_mcqs(subject, difficulty, grade, board, count):
    """Return in-memory MCQ objects for offline / degraded generation."""
    xp = {"easy": 10, "medium": 15, "hard": 20}.get(difficulty, 15)
    class_name = f"Class {grade}" if grade else "your class"
    board_name = board or "your board"

    templates = [
        {
            "text": (
                f"Which learning approach is most effective for {subject} "
                f"at the {difficulty} level in {class_name} ({board_name})?"
            ),
            "options": [
                "Study concepts with examples, then practice MCQs",
                "Memorise headings without understanding ideas",
                "Skip numerical or application-based questions",
                "Avoid revisiting mistakes after practice",
            ],
            "correct_answer": "Study concepts with examples, then practice MCQs",
            "explanation": (
                f"Strong {subject} preparation combines clear concepts, worked examples, "
                "and practice with feedback."
            ),
        },
        {
            "text": f"In {subject}, what should you check first when answering an exam MCQ?",
            "options": [
                "Read all four options and eliminate clearly wrong ones",
                "Pick the first option that looks familiar",
                "Skip the question without reading it fully",
                "Change your answer randomly if unsure",
            ],
            "correct_answer": "Read all four options and eliminate clearly wrong ones",
            "explanation": "Elimination improves accuracy, especially under timed exam conditions.",
        },
        {
            "text": (
                f"For a {difficulty} {subject} question about definitions, what is the best response?"
            ),
            "options": [
                "State the precise definition and connect it to an example",
                "Give only the chapter name",
                "Copy unrelated formulas",
                "Answer with a single word without context",
            ],
            "correct_answer": "State the precise definition and connect it to an example",
            "explanation": "Examiners reward clear definitions supported by a relevant example.",
        },
        {
            "text": f"How can you strengthen {subject} retention before tests?",
            "options": [
                "Active recall with short quizzes and spaced revision",
                "Reread notes once the night before only",
                "Avoid solving past-paper questions",
                "Study without timing yourself",
            ],
            "correct_answer": "Active recall with short quizzes and spaced revision",
            "explanation": "Active recall and spaced practice are proven revision strategies.",
        },
        {
            "text": (
                f"When stuck on a {subject} problem at {difficulty} difficulty, what should you do?"
            ),
            "options": [
                "Break it into smaller steps and recall related fundamentals",
                "Guess immediately to save time",
                "Leave every hard question blank",
                "Switch subjects without attempting the method",
            ],
            "correct_answer": "Break it into smaller steps and recall related fundamentals",
            "explanation": "Breaking problems into steps reveals the underlying concept being tested.",
        },
        {
            "text": f"Which habit best supports daily improvement in {subject}?",
            "options": [
                "Practise a few quality questions and review solutions",
                "Collect notes but never solve questions",
                "Focus only on easy topics",
                "Ignore explanations after practice",
            ],
            "correct_answer": "Practise a few quality questions and review solutions",
            "explanation": "Daily short practice with solution review builds long-term mastery.",
        },
    ]

    output = []
    for index in range(count):
        item = templates[index % len(templates)]
        output.append(
            Question(
                text=item["text"],
                question_type="mcq",
                options=item["options"],
                correct_answer=item["correct_answer"],
                explanation=item["explanation"],
                difficulty=difficulty,
                is_ai_generated=False,
                xp_reward=xp,
            )
        )
    return output