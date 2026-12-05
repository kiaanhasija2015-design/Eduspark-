"""Generate EduSpark 4-slide technical presentation (pip install python-pptx)."""

from pathlib import Path

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.util import Inches, Pt

OUT = Path(__file__).resolve().parent / "EduSpark-Technical-Presentation.pptx"
PURPLE = RGBColor(79, 70, 229)
DARK = RGBColor(30, 30, 40)
MUTED = RGBColor(100, 100, 120)


def add_slide(prs, header, bullets, footer=""):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    tp = slide.shapes.add_textbox(Inches(0.5), Inches(0.35), Inches(9), Inches(0.75)).text_frame.paragraphs[0]
    tp.text = header
    tp.font.size = Pt(26)
    tp.font.bold = True
    tp.font.color.rgb = PURPLE
    body = slide.shapes.add_textbox(Inches(0.55), Inches(1.05), Inches(9), Inches(5.9))
    tf = body.text_frame
    tf.word_wrap = True
    for i, line in enumerate(bullets):
        para = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        if line.startswith("  "):
            para.text = line.strip()
            para.font.size = Pt(12)
            para.font.color.rgb = MUTED
        else:
            para.text = line
            para.font.size = Pt(14)
            para.font.color.rgb = DARK
        para.space_after = Pt(5)
    if footer:
        fp = slide.shapes.add_textbox(Inches(0.5), Inches(6.9), Inches(9), Inches(0.35)).text_frame.paragraphs[0]
        fp.text = footer
        fp.font.size = Pt(10)
        fp.font.color.rgb = MUTED


def main():
    prs = Presentation()
    prs.slide_width = Inches(10)
    prs.slide_height = Inches(7.5)

    add_slide(
        prs,
        "EduSpark — What It Does",
        [
            "CBSE/ICSE/State learning platform for Class 1-12 (streams for XI-XII).",
            "Curriculum browser: subjects, chapters, rich notes, formulas, resources, progress.",
            "Practice: chapter questionnaires, Daily Challenge, AI-generated MCQs (Ollama).",
            "Exam Preparation: subject-based mock exams from sample papers/PYQs + performance stats.",
            "SparkAI tutor chat, XP/streaks/badges/leaderboard, saved notes, Google + email OTP auth.",
            "Tech: React 19 + Vite + TypeScript frontend; Django 5 + DRF + JWT backend.",
        ],
        "Repository: Eduspark-/backend  |  Eduspark-/Update design as specified",
    )

    add_slide(
        prs,
        "How It Works",
        [
            "Client (localhost:8443) sends JWT-authenticated requests to /api/*.",
            "Vite dev server proxies /api to Django runserver (127.0.0.1:8000).",
            "Apps: accounts, curriculum, content, quiz, ai_tutor, rewards, exams.",
            "Questions stored per subject/chapter; exams assemble mocks + grade attempts.",
            "Ollama (llama3.2:3b) powers AI tutor and optional quiz generation; DB fallbacks keep UX fast.",
            "PostgreSQL via DATABASE_URL, or SQLite if DATABASE_URL is empty (.env).",
        ],
        "Key endpoints: /api/curriculum/me/, /api/quiz/, /api/exams/mock-tests/generate/",
    )

    add_slide(
        prs,
        "Setup and Run (Commands)",
        [
            "1) Ollama (optional AI):  ollama pull llama3.2:3b",
            "2) Backend:",
            "  cd backend",
            "  copy .env.example .env",
            "  python -m venv .venv  &  .venv\\Scripts\\activate",
            "  pip install -r requirements.txt",
            "  python manage.py migrate",
            "  python manage.py seed_data",
            "  python manage.py createsuperuser",
            "  python manage.py runserver",
            "3) Frontend (new terminal):",
            "  cd \"Update design as specified\"",
            "  npm install  &  npm run dev",
            "4) Open http://localhost:8443  |  Admin http://127.0.0.1:8000/admin/",
        ],
        "New PC: migrate first; seed_data loads demo curriculum. OTP codes print in Django console.",
    )

    add_slide(
        prs,
        "How to Use",
        [
            "Register / login -> choose class, board, study subjects.",
            "Dashboard: daily goal, XP chart, streak, continue learning.",
            "Subjects -> chapter -> Information (study) + Questionnaire (MCQs).",
            "Daily Challenge: complete once per day for XP.",
            "Exam Prep -> Mock Tests: select subject -> Create mock from sample papers -> Start exam -> Submit.",
            "Performance tab shows your real mock stats after submit.",
            "Sample Papers tab: board PDF/PYQ links for selected subject.",
            "Extra commands: seed_chapter_content --class-level 11 --force  |  npm run build",
        ],
        "Env: backend/.env (GOOGLE_CLIENT_ID, DATABASE_URL, OLLAMA_BASE_URL, FRONTEND_URL)",
    )

    prs.save(OUT)
    print(f"Wrote {OUT}")


if __name__ == "__main__":
    main()