"""Views for exam preparation, mock tests, attempts, and sample papers."""

from django.db import models
from django.db.models import Avg, Max
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from quiz.views import _challenge_answer_correct

from .models import ExamAttempt, MockTest, SamplePaper
from .mock_builder import build_mock_test_for_subject, exam_setup_payload, sample_papers_for_subject
from .serializers import (
    ExamAttemptSerializer,
    GenerateMockTestSerializer,
    MockTestDetailSerializer,
    MockTestListSerializer,
    SamplePaperSerializer,
    SubmitExamAttemptSerializer,
)


@api_view(["GET"])
@permission_classes([AllowAny])
def exam_setup(request):
    """Subjects for exam prep with sample-paper and question-bank counts."""
    class_level = request.query_params.get("class_level") or request.query_params.get(
        "class"
    )
    board = request.query_params.get("board") or "CBSE"
    stream = request.query_params.get("stream", "")
    if request.user.is_authenticated:
        from accounts.models import StudentProfile

        profile = StudentProfile.objects.filter(user=request.user).first()
        if profile:
            if not class_level and profile.class_number:
                class_level = profile.class_number
            if profile.board_code:
                board = profile.board_code
            if profile.stream:
                stream = profile.stream

    try:
        class_level = int(class_level or 10)
    except (TypeError, ValueError):
        return Response(
            {"error": "class_level must be a number."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    payload = exam_setup_payload(
        class_level_number=class_level, board_code=board, stream=stream
    )
    if not payload:
        return Response(
            {"error": "No curriculum found for this class and board."},
            status=status.HTTP_404_NOT_FOUND,
        )
    return Response(payload)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def generate_mock_test(request):
    """Create or refresh a mock test for the chosen subject (sample paper pattern)."""
    serializer = GenerateMockTestSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    subject_id = serializer.validated_data["subject_id"]

    mock_test, error = build_mock_test_for_subject(subject_id)
    if not mock_test:
        return Response({"error": error}, status=status.HTTP_400_BAD_REQUEST)

    papers = sample_papers_for_subject(mock_test.subject)[:5]
    paper_refs = SamplePaperSerializer(papers, many=True).data

    return Response(
        {
            "mock_test": MockTestDetailSerializer(mock_test).data,
            "sample_papers": paper_refs,
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["GET"])
@permission_classes([AllowAny])
def mock_test_list(request):
    """List available mock tests with optional filtering."""
    qs = MockTest.objects.filter(is_active=True)

    class_level_id = request.query_params.get("class_level")
    board_id = request.query_params.get("board")
    subject_id = request.query_params.get("subject")

    if class_level_id:
        if str(class_level_id).isdigit():
            val = int(class_level_id)
            qs = qs.filter(
                models.Q(class_level_id=val) | models.Q(class_level__number=val)
            )
        else:
            qs = qs.filter(class_level_id=class_level_id)
    if board_id:
        if str(board_id).isdigit():
            qs = qs.filter(board_id=int(board_id))
        else:
            qs = qs.filter(board__name__iexact=board_id.strip())
    if subject_id:
        qs = qs.filter(subject_id=subject_id)

    serializer = MockTestListSerializer(qs, many=True)
    return Response(serializer.data)


@api_view(["GET"])
@permission_classes([AllowAny])
def mock_test_detail(request, test_id):
    """Get full mock test details including its questions."""
    try:
        mock_test = MockTest.objects.prefetch_related("questions").get(
            id=test_id, is_active=True
        )
    except MockTest.DoesNotExist:
        return Response(
            {"error": "Mock test not found."}, status=status.HTTP_404_NOT_FOUND
        )

    serializer = MockTestDetailSerializer(mock_test)
    return Response(serializer.data)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def mock_test_attempt(request, test_id):
    """Submit an attempt for a mock test and evaluate results."""
    try:
        mock_test = MockTest.objects.prefetch_related("questions").get(
            id=test_id, is_active=True
        )
    except MockTest.DoesNotExist:
        return Response(
            {"error": "Mock test not found."}, status=status.HTTP_404_NOT_FOUND
        )

    serializer = SubmitExamAttemptSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    answers = serializer.validated_data["answers"]
    time_taken = serializer.validated_data.get("time_taken_seconds", 0)

    questions = list(mock_test.questions.all())
    total_q = len(questions)
    correct_count = 0
    wrong_count = 0
    skipped_count = 0

    evaluations = []
    # Calculate marks per question
    marks_per_question = (
        round(mock_test.total_marks / total_q, 2) if total_q > 0 else 0
    )
    total_marks_obtained = 0.0

    for q in questions:
        q_id_str = str(q.id)
        user_ans = answers.get(q_id_str, "").strip()

        is_correct = False
        is_skipped = not user_ans

        if is_skipped:
            skipped_count += 1
        elif _challenge_answer_correct(
            q.correct_answer, user_ans, getattr(q, "options", None) or []
        ):
            is_correct = True
            correct_count += 1
            total_marks_obtained += marks_per_question
        else:
            wrong_count += 1

        evaluations.append(
            {
                "question_id": q.id,
                "question_text": q.text,
                "user_answer": user_ans,
                "correct_answer": q.correct_answer,
                "is_correct": is_correct,
                "is_skipped": is_skipped,
                "explanation": q.explanation,
            }
        )

    attempt = ExamAttempt.objects.create(
        user=request.user,
        mock_test=mock_test,
        total_questions=total_q,
        correct_answers=correct_count,
        wrong_answers=wrong_count,
        skipped_answers=skipped_count,
        marks_obtained=round(total_marks_obtained, 2),
        time_taken_seconds=time_taken,
        answers_data={"evaluations": evaluations},
    )
    attempt.finalize()

    return Response(
        {
            "attempt": ExamAttemptSerializer(attempt).data,
            "evaluations": evaluations,
            "passing_marks": mock_test.passing_marks,
            "total_marks": mock_test.total_marks,
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def exam_performance(request):
    """Get student's exam performance report and past attempts."""
    from datetime import timedelta

    attempts = ExamAttempt.objects.filter(
        user=request.user, is_completed=True
    ).select_related("mock_test")

    total_attempts = attempts.count()
    if total_attempts == 0:
        return Response(
            {
                "total_attempts": 0,
                "passed_count": 0,
                "pass_rate": 0.0,
                "average_percentage": 0.0,
                "highest_percentage": 0.0,
                "highest_test_title": "",
                "attempts_this_week": 0,
                "recent_attempts": [],
            }
        )

    passed_count = attempts.filter(is_passed=True).count()
    avg_score = attempts.aggregate(Avg("score_percentage"))[
        "score_percentage__avg"
    ] or 0.0
    highest_score = attempts.aggregate(Max("score_percentage"))[
        "score_percentage__max"
    ] or 0.0
    pass_rate = round((passed_count / total_attempts) * 100, 1)

    week_start = timezone.localdate() - timedelta(days=6)
    attempts_this_week = attempts.filter(completed_at__date__gte=week_start).count()

    best_attempt = attempts.order_by("-score_percentage", "-completed_at").first()
    highest_test_title = best_attempt.mock_test.title if best_attempt else ""

    recent_attempts = attempts.order_by("-completed_at")[:10]

    return Response(
        {
            "total_attempts": total_attempts,
            "passed_count": passed_count,
            "pass_rate": pass_rate,
            "average_percentage": round(avg_score, 1),
            "highest_percentage": round(highest_score, 1),
            "highest_test_title": highest_test_title,
            "attempts_this_week": attempts_this_week,
            "recent_attempts": ExamAttemptSerializer(recent_attempts, many=True).data,
        }
    )


@api_view(["GET"])
@permission_classes([AllowAny])
def sample_paper_list(request):
    """List sample papers and previous year papers."""
    qs = SamplePaper.objects.all().select_related("class_level", "board", "subject")

    class_level_id = request.query_params.get("class_level")
    board_id = request.query_params.get("board")
    subject_id = request.query_params.get("subject")
    year = request.query_params.get("year")
    paper_type = request.query_params.get("paper_type")

    if class_level_id:
        if str(class_level_id).isdigit():
            val = int(class_level_id)
            qs = qs.filter(
                models.Q(class_level_id=val) | models.Q(class_level__number=val)
            )
        else:
            qs = qs.filter(class_level_id=class_level_id)
    if board_id:
        if str(board_id).isdigit():
            qs = qs.filter(board_id=int(board_id))
        else:
            qs = qs.filter(board__name__iexact=board_id.strip())
    if subject_id:
        qs = qs.filter(subject_id=subject_id)
    if year:
        qs = qs.filter(year=year)
    if paper_type:
        qs = qs.filter(paper_type=paper_type)

    serializer = SamplePaperSerializer(qs, many=True)
    return Response(serializer.data)
