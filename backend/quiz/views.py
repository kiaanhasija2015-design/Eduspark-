"""Views for quiz engine: question generation, attempts, and daily challenges."""

import re

from django.core.cache import cache
from django.db.models import Q
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response

from .daily_fallback import build_fallback_daily_mcqs
from .models import Question, QuizAttempt, QuizAnswer, DailyChallenge
from .serializers import (
    QuestionSerializer,
    QuizResultSerializer,
    DailyChallengeSerializer,
    DailyChallengeCompleteSerializer,
    DailyChallengeGenerateSerializer,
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
    """Generate quiz questions using the local Llama model based on grade, board, topic."""
    serializer = GenerateQuizSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    questions: list = []
    needed = data["num_questions"]
    q_type = (data.get("question_type") or "mcq").strip().lower()
    if q_type in ("all", "any"):
        q_type = ""

    topic_prompt = data["topic"]
    if data.get("subject"):
        topic_prompt = f'{data["subject"]}: {data["topic"]}'

    def _typed_chapter_qs(chapter_id: int):
        qs = Question.objects.filter(chapter_id=chapter_id, is_important=True)
        if q_type:
            qs = qs.filter(question_type=q_type)
        return qs

    chapter_id = data.get("chapter_id")
    force_ai = bool(data.get("force_ai"))

    # Instant path: chapter bank already has enough questions (no Llama wait).
    if chapter_id and not force_ai:
        bank_qs = _typed_chapter_qs(int(chapter_id))
        if bank_qs.count() >= needed:
            rows = list(bank_qs.order_by("?")[:needed])
            serializer = QuestionSerializer(rows, many=True)
            return Response(serializer.data)

    ai_needed = needed
    if chapter_id and not force_ai:
        bank_count = _typed_chapter_qs(int(chapter_id)).count()
        ai_needed = max(0, needed - bank_count)
        if ai_needed == 0:
            rows = list(_typed_chapter_qs(int(chapter_id)).order_by("?")[:needed])
            serializer = QuestionSerializer(rows, many=True)
            return Response(serializer.data)

    try:
        from ai_tutor.llama_client import generate_quiz_questions

        if ai_needed > 0:
            questions = generate_quiz_questions(
                grade=data["grade"],
                board=data["board"],
                topic=topic_prompt,
                question_type=q_type or "mcq",
                num_questions=ai_needed if not force_ai else needed,
                difficulty=data.get("difficulty", "medium"),
            )
    except Exception:
        questions = []

    def _db_fill(queryset, limit: int) -> None:
        nonlocal questions
        if limit <= 0:
            return
        exclude_ids = [q.pk for q in questions if getattr(q, "pk", None)]
        if exclude_ids:
            queryset = queryset.exclude(pk__in=exclude_ids)
        for row in queryset.order_by("?")[:limit]:
            questions.append(row)

    if len(questions) < needed and chapter_id:
        _db_fill(_typed_chapter_qs(int(chapter_id)), needed - len(questions))

    if len(questions) < needed:
        from curriculum.subject_options import resolve_board_name

        board_code = resolve_board_name(data["board"])
        qs = Question.objects.filter(
            subject__class_board__class_level__number=data["grade"],
            subject__class_board__board__name__iexact=board_code,
        )
        if data.get("subject"):
            qs = qs.filter(subject__name__iexact=data["subject"].strip())
        if q_type:
            qs = qs.filter(question_type=q_type)
        if data.get("topic"):
            qs = qs.filter(
                Q(chapter__title__icontains=data["topic"])
                | Q(text__icontains=data["topic"][:80])
            )
        _db_fill(qs, needed - len(questions))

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

            is_correct = _challenge_answer_correct(
                question.correct_answer,
                user_answer,
                question.options,
            )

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


def _question_xp(difficulty: str) -> int:
    return {"easy": 10, "medium": 15, "hard": 20}.get(difficulty, 15)


def _clean_challenge_question_text(text: str) -> str:
    cleaned = str(text or "").strip()
    cleaned = re.sub(r"^\[[^\]]+\]\s*", "", cleaned)
    cleaned = cleaned.replace("«", "").replace("»", "")
    cleaned = re.sub(r"\s+", " ", cleaned)
    return cleaned.strip()


_PLACEHOLDER_OPTION_MARKERS = (
    "pure grammar without concepts",
    "unrelated historical dates",
    "only lab equipment names",
    "only map-sketching without theory",
    "ignore board syllabus entirely",
    "skip the chapter entirely",
    "only read the title once",
    "avoid timed practice",
    "solve 5 important questions and review definitions",
)

_META_STEM_MARKERS = (
    "which learning goal best matches",
    "before the exam, what is the best revision strategy",
    "belongs to the subject",
    "how would you connect",
    "design a 5-mark answer plan",
    "students study",
    "which learning approach is most effective for",
    "what should you check first when answering an exam mcq",
    "how can you strengthen",
    "when stuck on a",
    "which habit best supports daily improvement",
)


def _subject_aliases(name: str) -> set[str]:
    n = (name or "").strip().lower()
    aliases = {n} if n else set()
    if n == "mathematics":
        aliases.update({"mathematics", "maths", "math"})
    elif n in {"maths", "math"}:
        aliases.update({"mathematics", "maths", "math"})
    return aliases


def _tagged_subject_mismatch(question, expected_subject: str) -> bool:
    """Reject DB rows tagged `[Board Class N · Subject · Ch.K]` for another subject."""
    if not expected_subject:
        return False
    raw = str(question.text or "")
    match = re.match(r"^\[([^\]]+)\]", raw)
    if not match:
        return False
    parts = [p.strip().lower() for p in match.group(1).split("·")]
    if len(parts) < 2:
        return False
    tagged = parts[1]
    allowed = _subject_aliases(expected_subject)
    if any(alias in tagged or tagged in alias for alias in allowed):
        return False
    return True


def _is_placeholder_mcq(question) -> bool:
    """Generic chapter_seed / study-habit templates — not real subject MCQs."""
    text = _clean_challenge_question_text(question.text).lower()
    if any(marker in text for marker in _META_STEM_MARKERS):
        return True
    if "assertion (a): questions from" in text:
        return True
    options = [str(o).lower() for o in (question.options or [])]
    return any(
        marker in opt for opt in options for marker in _PLACEHOLDER_OPTION_MARKERS
    )


def _is_usable_mcq(question, *, expected_subject: str = "") -> bool:
    options = question.options or []
    text = _clean_challenge_question_text(question.text)
    return (
        question.question_type == "mcq"
        and len(options) >= 2
        and text
        and "__________" not in text
        and not _is_placeholder_mcq(question)
        and not _tagged_subject_mismatch(question, expected_subject)
    )


def _question_identity(question) -> int | str:
    pk = getattr(question, "pk", None)
    return pk if pk is not None else id(question)


def _append_usable_mcqs(
    questions: list,
    rows,
    limit: int,
    seen: set,
    *,
    expected_subject: str = "",
) -> None:
    for row in rows:
        key = _question_identity(row)
        if key in seen:
            continue
        if not _is_usable_mcq(row, expected_subject=expected_subject):
            continue
        questions.append(row)
        seen.add(key)
        if len(questions) >= limit:
            return


def _fill_challenge_from_ollama(
    questions: list,
    seen: set,
    *,
    grade: int,
    board: str,
    subject: str,
    difficulty: str,
    target: int,
) -> None:
    need = target - len(questions)
    if need <= 0:
        return
    try:
        from ai_tutor.llama_client import generate_quiz_questions

        generated = generate_quiz_questions(
            grade=grade,
            board=board,
            topic=f"{subject} — Class {grade} exam-style MCQs only",
            question_type="mcq",
            num_questions=min(need, 5),
            difficulty=difficulty,
        )
        _append_usable_mcqs(
            questions,
            generated,
            target,
            seen,
            expected_subject=subject,
        )
    except Exception:
        pass


def _daily_bank_queries(grade: int, board: str, subject: str, difficulty: str):
    from curriculum.subject_options import resolve_board_name

    board_code = resolve_board_name(board)
    scoped = Question.objects.filter(
        question_type="mcq",
        subject__class_board__class_level__number=grade,
        subject__class_board__board__name__iexact=board_code,
    )
    by_subject = scoped.filter(subject__name__iexact=subject)
    by_subject_loose = scoped.filter(subject__name__icontains=subject)
    return (
        by_subject.filter(difficulty=difficulty),
        by_subject,
        by_subject_loose.filter(difficulty=difficulty),
        by_subject_loose,
    )


def _daily_session_cache_key(user_id: int, day) -> str:
    return f"daily_challenge_session:{user_id}:{day.isoformat()}"


def _challenge_answer_correct(correct_answer, user_answer: str, options: list | None = None) -> bool:
    from ai_tutor.llama_client import resolve_mcq_correct_answer

    picked = str(user_answer or "").strip()
    if not picked:
        return False
    options = options or []
    if options:
        resolved = resolve_mcq_correct_answer(options, correct_answer)
        if picked == str(resolved):
            return True
        picked_low = picked.lower()
        for index, option in enumerate(options):
            if picked_low == str(option).strip().lower():
                try:
                    correct_index = int(str(resolved))
                    return index == correct_index
                except (TypeError, ValueError):
                    return str(option).strip().lower() == str(resolved).strip().lower()
        return picked_low == str(resolved).strip().lower()
    return picked.lower() == str(correct_answer).strip().lower()


def _serialize_challenge_question(question, question_id: int, difficulty: str) -> dict:
    options = question.options or []
    correct_answer = question.correct_answer
    if question.question_type == "mcq" and options:
        from ai_tutor.llama_client import resolve_mcq_correct_answer

        correct_answer = resolve_mcq_correct_answer(options, correct_answer)
    public_id = question.pk if getattr(question, "pk", None) else 900_000 + question_id
    return {
        "id": public_id,
        "question_type": question.question_type,
        "difficulty": getattr(question, "difficulty", difficulty) or difficulty,
        "text": _clean_challenge_question_text(question.text),
        "options": options,
        "correct_answer": correct_answer,
        "explanation": question.explanation or "",
        "xp_reward": getattr(question, "xp_reward", None) or _question_xp(difficulty),
    }


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def generate_daily_challenge(request):
    """Build a personalised daily challenge (question bank first, optional Llama)."""
    serializer = DailyChallengeGenerateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    subject = serializer.validated_data["subject"].strip()
    difficulty = serializer.validated_data["difficulty"]
    use_ai = bool(serializer.validated_data.get("use_ai"))

    grade = 10
    board = "CBSE"
    if hasattr(request.user, "profile") and request.user.profile:
        profile = request.user.profile
        if profile.class_level:
            grade = profile.class_level.number
        elif profile.class_number:
            grade = profile.class_number
        if profile.board:
            board = profile.board.name

    target = 5
    questions: list = []
    seen: set = set()

    bank_layers = _daily_bank_queries(grade, board, subject, difficulty)
    for layer in bank_layers:
        if len(questions) >= target:
            break
        _append_usable_mcqs(
            questions,
            layer.order_by("?")[: target * 8],
            target,
            seen,
            expected_subject=subject,
        )

    if len(questions) < target:
        _fill_challenge_from_ollama(
            questions,
            seen,
            grade=grade,
            board=board,
            subject=subject,
            difficulty=difficulty,
            target=target,
        )

    if len(questions) < target:
        for row in build_fallback_daily_mcqs(
            subject,
            difficulty,
            grade,
            board,
            target - len(questions),
        ):
            if not _is_usable_mcq(row, expected_subject=subject):
                continue
            questions.append(row)
            seen.add(_question_identity(row))

    if len(questions) < 5:
        return Response(
            {"error": "Could not generate questions right now. Try again in a moment."},
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    questions = questions[:5]
    today = timezone.now().date()
    title = f"Daily Spark Challenge: {subject}"
    payload = {
        "id": int(today.strftime("%Y%m%d")),
        "date": today.isoformat(),
        "title": title,
        "description": (
            f"5 {difficulty} questions on {subject}. "
            "Finish within 15 minutes to earn bonus XP."
        ),
        "xp_bonus": 200,
        "time_limit_seconds": 900,
        "question_count": len(questions),
        "subject": subject,
        "difficulty": difficulty,
        "questions": [
            _serialize_challenge_question(q, index + 1, difficulty)
            for index, q in enumerate(questions)
        ],
    }
    if hasattr(request, "user") and request.user.is_authenticated:
        cache.set(
            _daily_session_cache_key(request.user.id, today),
            {
                "subject": subject,
                "difficulty": difficulty,
                "xp_bonus": payload["xp_bonus"],
                "questions": payload["questions"],
            },
            timeout=60 * 60 * 24,
        )
    return Response(payload)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def complete_daily_challenge(request):
    """Score a finished daily challenge, award XP, and update streak / dashboard rollups."""
    serializer = DailyChallengeCompleteSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data
    today = timezone.localdate()

    if QuizAttempt.objects.filter(
        user=request.user,
        quiz_type="daily_challenge",
        completed_at__date=today,
    ).exists():
        profile = request.user.profile
        return Response(
            {
                "already_completed": True,
                "message": "You already completed today's daily challenge.",
                "stats": {
                    "xp_points": profile.xp_points,
                    "daily_streak": profile.daily_streak,
                    "longest_streak": profile.longest_streak,
                    "coins": profile.coins,
                },
            },
            status=status.HTTP_200_OK,
        )

    session = cache.get(_daily_session_cache_key(request.user.id, today))
    if not session or not session.get("questions"):
        return Response(
            {"error": "Challenge session expired. Start a new daily challenge."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    answers_by_id = {
        row["question_id"]: row["user_answer"]
        for row in data["answers"]
    }
    session_questions = session["questions"]
    correct = 0
    wrong = 0
    skipped = 0
    question_xp = 0

    for item in session_questions:
        qid = item["id"]
        user_answer = answers_by_id.get(qid, "")
        if not str(user_answer).strip():
            skipped += 1
            continue
        if _challenge_answer_correct(item.get("correct_answer"), user_answer, item.get("options")):
            correct += 1
            question_xp += int(item.get("xp_reward") or _question_xp(item.get("difficulty") or session["difficulty"]))
        else:
            wrong += 1

    bonus = int(session.get("xp_bonus") or 200) if correct >= 3 else 50
    total_xp = question_xp + bonus
    subject = session.get("subject") or "Daily Challenge"
    title = f"Daily Spark Challenge: {subject}"

    from rewards.xp_utils import award_xp

    award_xp(request.user, total_xp, "daily_challenge", title)

    profile = request.user.profile
    profile.total_questions_solved += len(session_questions)
    profile.save(update_fields=["total_questions_solved"])

    total_questions = len(session_questions)
    score_pct = round((correct / total_questions) * 100, 1) if total_questions else 0.0
    QuizAttempt.objects.create(
        user=request.user,
        title=title,
        quiz_type="daily_challenge",
        total_questions=total_questions,
        correct_answers=correct,
        wrong_answers=wrong,
        skipped=skipped,
        score_percentage=score_pct,
        xp_earned=total_xp,
        time_taken_seconds=int(data.get("time_taken_seconds") or 0),
        is_completed=True,
        completed_at=timezone.now(),
    )

    cache.delete(_daily_session_cache_key(request.user.id, today))
    profile.refresh_from_db()

    return Response(
        {
            "already_completed": False,
            "correct": correct,
            "total": total_questions,
            "xp_earned": total_xp,
            "xp_from_questions": question_xp,
            "xp_bonus": bonus,
            "stats": {
                "xp_points": profile.xp_points,
                "daily_streak": profile.daily_streak,
                "longest_streak": profile.longest_streak,
                "coins": profile.coins,
                "total_questions_solved": profile.total_questions_solved,
            },
        }
    )


@api_view(["GET"])
@permission_classes([AllowAny])
def important_questions(request):
    """Get important/frequently asked questions by chapter."""
    chapter_id = request.query_params.get("chapter_id")
    subject_id = request.query_params.get("subject_id")

    if chapter_id:
        try:
            from content.chapter_seed import chapter_needs_seed, seed_chapter_content_fast
            from curriculum.models import Chapter

            chapter = Chapter.objects.filter(pk=int(chapter_id), is_active=True).first()
            if chapter and chapter_needs_seed(chapter):
                seed_chapter_content_fast(chapter)
        except (ValueError, TypeError):
            pass

    qs = Question.objects.filter(is_important=True)
    if chapter_id:
        qs = qs.filter(chapter_id=chapter_id)
    if subject_id:
        qs = qs.filter(subject_id=subject_id)

    serializer = QuestionSerializer(qs[:30], many=True)
    return Response(serializer.data)
