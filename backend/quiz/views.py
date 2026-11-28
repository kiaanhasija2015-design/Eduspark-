"""Views for quiz engine: question generation, attempts, and daily challenges."""

from django.db.models import Q
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response

from .models import Question, QuizAttempt, QuizAnswer, DailyChallenge
from .serializers import (
    QuestionSerializer,
    QuizResultSerializer,
    DailyChallengeSerializer,
    GenerateQuizSerializer,
)


@api_view(["GET"])
@permission_classes([AllowAny])
def question_list(request):
    """Get questions with filters (subject, chapter, type, difficulty)."""
    qs = Question.objects.all()

    subject_id = request.query_params.get("subject_id")
    chapter_id = request.query_params.get("chapter_id")
    question_type = request.query_params.get("type")
    difficulty = request.query_params.get("difficulty")
    important_only = request.query_params.get("important")

    if subject_id:
        qs = qs.filter(subject_id=subject_id)
    if chapter_id:
        qs = qs.filter(chapter_id=chapter_id)
    if question_type:
        qs = qs.filter(question_type=question_type)
    if difficulty:
        qs = qs.filter(difficulty=difficulty)
    if important_only:
        qs = qs.filter(is_important=True)

    qs = qs.order_by("?")[:20]  # Random selection, max 20
    serializer = QuestionSerializer(qs, many=True)
    return Response(serializer.data)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def generate_quiz(request):
    """Generate quiz questions using AI (Gemini) based on grade, board, topic."""
    serializer = GenerateQuizSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    # Try to find existing questions first
    qs = Question.objects.filter(
        subject__class_board__class_level__number=data["grade"],
        subject__class_board__board__name__iexact=data["board"],
        question_type=data.get("question_type", "mcq"),
        difficulty=data.get("difficulty", "medium"),
    )

    if data.get("topic"):
        qs = qs.filter(
            Q(text__icontains=data["topic"])
            | Q(chapter__title__icontains=data["topic"])
        )

    questions = list(qs.order_by("?")[: data["num_questions"]])

    # If not enough questions, try AI generation
    if len(questions) < data["num_questions"]:
        try:
            from ai_tutor.gemini_client import generate_quiz_questions
            ai_questions = generate_quiz_questions(
                grade=data["grade"],
                board=data["board"],
                topic=data["topic"],
                question_type=data.get("question_type", "mcq"),
                num_questions=data["num_questions"] - len(questions),
                difficulty=data.get("difficulty", "medium"),
            )
            questions.extend(ai_questions)
        except Exception:
            pass  # Fall back to whatever questions we have

    serializer = QuestionSerializer(questions, many=True)
    return Response(serializer.data)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def submit_attempt(request):
    """Submit a complete quiz attempt with all answers."""
    answers_data = request.data.get("answers", [])
    quiz_type = request.data.get("quiz_type", "practice")
    title = request.data.get("title", "Quiz")

    if not answers_data:
        return Response(
            {"error": "No answers provided"},
            status=status.HTTP_400_BAD_REQUEST,
        )

    # Create attempt
    attempt = QuizAttempt.objects.create(
        user=request.user,
        title=title,
        quiz_type=quiz_type,
        total_questions=len(answers_data),
    )

    correct = 0
    wrong = 0
    skipped = 0
    total_time = 0

    for answer_data in answers_data:
        try:
            question = Question.objects.get(id=answer_data.get("question_id"))
            user_answer = str(answer_data.get("user_answer", ""))
            time_taken = answer_data.get("time_taken_seconds", 0)
            total_time += time_taken

            is_correct = user_answer == str(question.correct_answer)

            if not user_answer:
                skipped += 1
            elif is_correct:
                correct += 1
            else:
                wrong += 1

            QuizAnswer.objects.create(
                attempt=attempt,
                question=question,
                user_answer=user_answer,
                is_correct=is_correct,
                time_taken_seconds=time_taken,
            )
        except Question.DoesNotExist:
            continue

    attempt.correct_answers = correct
    attempt.wrong_answers = wrong
    attempt.skipped = skipped
    attempt.time_taken_seconds = total_time
    attempt.finalize()

    return Response(
        QuizResultSerializer(attempt).data,
        status=status.HTTP_201_CREATED,
    )


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def attempt_results(request, attempt_id):
    """Get detailed results for a quiz attempt."""
    try:
        attempt = QuizAttempt.objects.get(id=attempt_id, user=request.user)
    except QuizAttempt.DoesNotExist:
        return Response(
            {"error": "Attempt not found"}, status=status.HTTP_404_NOT_FOUND
        )

    return Response(QuizResultSerializer(attempt).data)


@api_view(["GET"])
@permission_classes([AllowAny])
def daily_challenge(request):
    """Get today's daily challenge."""
    today = timezone.now().date()
    try:
        challenge = DailyChallenge.objects.get(date=today, is_active=True)
    except DailyChallenge.DoesNotExist:
        # If no challenge for today, get the most recent one
        challenge = DailyChallenge.objects.filter(is_active=True).first()
        if not challenge:
            return Response(
                {"message": "No daily challenge available today."},
                status=status.HTTP_404_NOT_FOUND,
            )

    return Response(DailyChallengeSerializer(challenge).data)


@api_view(["GET"])
@permission_classes([AllowAny])
def important_questions(request):
    """Get important/frequently asked questions by chapter."""
    chapter_id = request.query_params.get("chapter_id")
    subject_id = request.query_params.get("subject_id")

    if chapter_id:
        try:
            from content.chapter_seed import chapter_needs_seed, seed_chapter_content
            from curriculum.models import Chapter

            chapter = Chapter.objects.filter(pk=int(chapter_id), is_active=True).first()
            if chapter and chapter_needs_seed(chapter):
                seed_chapter_content(chapter, use_internet=True)
        except (ValueError, TypeError):
            pass

    qs = Question.objects.filter(is_important=True)
    if chapter_id:
        qs = qs.filter(chapter_id=chapter_id)
    if subject_id:
        qs = qs.filter(subject_id=subject_id)

    serializer = QuestionSerializer(qs[:30], many=True)
    return Response(serializer.data)
