"""Build timed mock exams from the question bank using sample-paper metadata."""

import random
from datetime import datetime

from curriculum.models import Board, ClassBoard, ClassLevel, Subject
from quiz.models import Question
from quiz.views import _is_usable_mcq

from .models import MockTest, SamplePaper


def _resolve_class_board(*, class_level_number: int, board_code: str) -> ClassBoard | None:
    board_name = board_code or "CBSE"
    if board_name.upper() == "STATE":
        board = Board.objects.filter(name__icontains="state").first()
    else:
        board = Board.objects.filter(name__iexact=board_name).first()
    if not board:
        return None
    class_level = ClassLevel.objects.filter(number=class_level_number).first()
    if not class_level:
        return None
    return ClassBoard.objects.filter(
        class_level=class_level, board=board, is_active=True
    ).first()


def sample_papers_for_subject(subject: Subject):
    return (
        SamplePaper.objects.filter(
            class_level=subject.class_board.class_level,
            board=subject.class_board.board,
            subject=subject,
        )
        .select_related("class_level", "board", "subject")
        .order_by("-year", "-created_at")
    )


def usable_mcqs_queryset(subject: Subject):
    rows = Question.objects.filter(subject=subject).order_by("-is_important", "-id")
    return [q for q in rows if _is_usable_mcq(q)]


def exam_blueprint(subject: Subject, papers, usable_count: int) -> dict:
    class_num = subject.class_board.class_level.number
    # Board sample papers are often ~80 marks; scale down when the bank is smaller.
    if class_num <= 10:
        target_questions = 30
        marks_per_question = 2
        duration_minutes = 90
        passing_ratio = 0.33
    elif class_num == 11:
        target_questions = 25
        marks_per_question = 2
        duration_minutes = 75
        passing_ratio = 0.33
    else:
        target_questions = 20
        marks_per_question = 2
        duration_minutes = 60
        passing_ratio = 0.33

    num_questions = min(target_questions, usable_count)
    if num_questions < 5 and usable_count >= 5:
        num_questions = min(15, usable_count)
    if num_questions == 0:
        num_questions = min(10, usable_count)

    total_marks = max(num_questions * marks_per_question, num_questions)
    passing_marks = max(1, round(total_marks * passing_ratio))

    reference = papers.filter(paper_type__in=["sample", "pyq"]).first() or papers.first()
    ref_year = reference.year if reference else datetime.now().year
    board_name = subject.class_board.board.name
    class_name = subject.class_board.class_level.name

    if reference:
        description = (
            f"Timed mock aligned with official {board_name} sample papers and PYQs for "
            f"{subject.name} ({reference.title})."
        )
    else:
        description = (
            f"Full-length style mock for {class_name} {board_name} {subject.name}, "
            "using your chapter question bank."
        )

    instructions = (
        "1. Answer all questions within the time limit.\n"
        "2. Each question carries equal marks unless stated otherwise.\n"
        "3. Review answers before submitting.\n"
        f"4. Pattern reference: {board_name} {subject.name} sample papers ({ref_year})."
    )

    title = f"{class_name} {board_name} {subject.name} — Sample Paper Mock {ref_year}"

    return {
        "num_questions": num_questions,
        "total_marks": total_marks,
        "passing_marks": passing_marks,
        "duration_minutes": duration_minutes,
        "title": title,
        "description": description,
        "instructions": instructions,
        "reference_year": ref_year,
    }


def build_mock_test_for_subject(subject_id: int) -> tuple[MockTest | None, str]:
    try:
        subject = Subject.objects.select_related(
            "class_board__class_level", "class_board__board"
        ).get(pk=subject_id, is_active=True)
    except Subject.DoesNotExist:
        return None, "Subject not found."

    papers = sample_papers_for_subject(subject)
    usable = usable_mcqs_queryset(subject)
    if len(usable) < 5:
        return None, (
            f"Not enough questions in the bank for {subject.name} yet. "
            "Open chapters and complete questionnaires to build more questions."
        )

    blueprint = exam_blueprint(subject, papers, len(usable))
    pick_count = blueprint["num_questions"]
    pool = usable[:]
    random.shuffle(pool)
    picked = pool[:pick_count]

    mock_title = blueprint["title"]
    mock_test, _ = MockTest.objects.update_or_create(
        title=mock_title,
        defaults={
            "description": blueprint["description"],
            "class_level": subject.class_board.class_level,
            "board": subject.class_board.board,
            "subject": subject,
            "duration_minutes": blueprint["duration_minutes"],
            "total_marks": blueprint["total_marks"],
            "passing_marks": blueprint["passing_marks"],
            "instructions": blueprint["instructions"],
            "is_active": True,
        },
    )
    mock_test.questions.set(picked)
    return mock_test, ""


def exam_setup_payload(*, class_level_number: int, board_code: str, stream: str = ""):
    class_board = _resolve_class_board(
        class_level_number=class_level_number, board_code=board_code
    )
    if not class_board:
        return None

    from curriculum.catalog import filter_for_stream, templates_for_class

    subjects = list(
        Subject.objects.filter(class_board=class_board, is_active=True).order_by(
            "order", "name"
        )
    )
    if class_board.class_level.number >= 11:
        stream = stream or "Science"
        allowed = {
            t.name
            for t in filter_for_stream(
                templates_for_class(class_board.class_level.number), stream
            )
        }
        subjects = [s for s in subjects if s.name in allowed]

    rows = []
    for subject in subjects:
        papers = sample_papers_for_subject(subject)
        sample_count = papers.filter(paper_type="sample").count()
        pyq_count = papers.filter(paper_type="pyq").count()
        bank_count = len(usable_mcqs_queryset(subject))
        rows.append(
            {
                "id": subject.id,
                "name": subject.name,
                "subject_type": subject.subject_type,
                "sample_paper_count": papers.count(),
                "official_sample_count": sample_count,
                "pyq_count": pyq_count,
                "question_bank_count": bank_count,
                "can_generate": bank_count >= 5,
                "latest_paper_year": papers.first().year if papers.exists() else None,
            }
        )

    return {
        "class_level": class_board.class_level.number,
        "class_name": class_board.class_level.name,
        "board_name": class_board.board.name,
        "stream": stream or "",
        "subjects": rows,
    }