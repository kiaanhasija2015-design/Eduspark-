"""Aggregate live dashboard data for the signed-in student."""

from datetime import timedelta

from django.db.models import Sum
from django.utils import timezone

from accounts.models import StudentProfile
from .leaderboard_query import build_leaderboard
from content.models import UserProgress
from exams.models import MockTest
from quiz.models import DailyChallenge

from .models import DailyActivity, UserBadge, XPHistory


def _class_label(profile):
    if profile.class_roman:
        return f"Class {profile.class_roman}"
    if profile.class_number:
        return f"Class {profile.class_number}"
    if profile.class_level_id:
        return profile.class_level.name
    return "Class not set"


def _board_label(profile):
    if not profile.board_code:
        if profile.board_id:
            return profile.board.name
        return "Board not set"
    if profile.board_code == "STATE":
        return "State Board"
    return profile.board_code


def _xp_by_day(user, start, end):
    rows = (
        XPHistory.objects.filter(
            user=user,
            created_at__date__gte=start,
            created_at__date__lte=end,
        )
        .values("created_at__date")
        .annotate(total=Sum("amount"))
    )
    out = {row["created_at__date"]: int(row["total"] or 0) for row in rows}
    # Fallback if history predates logging but daily rows exist
    activity = DailyActivity.objects.filter(
        user=user,
        activity_date__gte=start,
        activity_date__lte=end,
    )
    for row in activity:
        if row.activity_date not in out and row.xp_earned:
            out[row.activity_date] = row.xp_earned
    return out


def _performance_week(user, today):
    start = today - timedelta(days=6)
    totals = _xp_by_day(user, start, today)
    points = []
    for offset in range(6, -1, -1):
        day = today - timedelta(days=offset)
        points.append(
            {
                "label": day.strftime("%a"),
                "date": day.isoformat(),
                "xp": totals.get(day, 0),
            }
        )
    return points


def _performance_month(user, today):
    points = []
    for week_index in range(3, -1, -1):
        week_end = today - timedelta(days=week_index * 7)
        week_start = week_end - timedelta(days=6)
        totals = _xp_by_day(user, week_start, week_end)
        xp = sum(totals.get(week_start + timedelta(days=i), 0) for i in range(7))
        points.append(
            {
                "label": week_start.strftime("%d %b"),
                "date": week_start.isoformat(),
                "xp": xp,
            }
        )
    return points


def _recent_learning(user, limit=4):
    rows = (
        UserProgress.objects.filter(user=user, chapter__isnull=False)
        .select_related("chapter__subject")
        .order_by("-last_accessed")[:limit]
    )
    items = []
    for row in rows:
        chapter = row.chapter
        subject = chapter.subject if chapter else None
        items.append(
            {
                "subject_name": subject.name if subject else "Subject",
                "chapter_title": chapter.title if chapter else "Chapter",
                "progress_percentage": row.progress_percentage,
                "chapter_id": chapter.id if chapter else None,
            }
        )
    if items:
        return items

    if hasattr(user, "profile"):
        profile = user.profile
        for name in (profile.study_subjects or [])[:limit]:
            items.append(
                {
                    "subject_name": name,
                    "chapter_title": "Open subjects to start learning",
                    "progress_percentage": 0,
                    "chapter_id": None,
                }
            )
    return items


def _leaderboard_top(user, limit=5):
    return build_leaderboard(request_user=user, sort="xp", limit=limit)


def _achievements(user, limit=4):
    earned = (
        UserBadge.objects.filter(user=user)
        .select_related("badge")
        .order_by("-earned_at")[:limit]
    )
    return [
        {
            "icon": row.badge.icon,
            "title": row.badge.name,
            "color": row.badge.color,
        }
        for row in earned
    ]


def _upcoming_tests(profile, limit=3):
    queryset = MockTest.objects.filter(is_active=True).select_related("subject", "class_level", "board")
    if profile.class_level_id:
        queryset = queryset.filter(class_level_id=profile.class_level_id)
    if profile.board_id:
        queryset = queryset.filter(board_id=profile.board_id)
    tests = queryset.order_by("-created_at")[:limit]
    return [
        {
            "id": test.id,
            "subject": test.subject.name if test.subject else test.title,
            "title": test.title,
            "type": "Mock test",
            "duration_minutes": test.duration_minutes,
        }
        for test in tests
    ]


def _daily_challenge(today):
    challenge = (
        DailyChallenge.objects.filter(date=today, is_active=True)
        .prefetch_related("questions")
        .first()
    )
    if not challenge:
        challenge = (
            DailyChallenge.objects.filter(is_active=True)
            .order_by("-date")
            .prefetch_related("questions")
            .first()
        )
    if not challenge:
        return None
    return {
        "title": challenge.title,
        "description": challenge.description or "Complete today's timed challenge to earn bonus XP.",
        "xp_bonus": challenge.xp_bonus,
        "time_limit_seconds": challenge.time_limit_seconds,
        "question_count": challenge.questions.count(),
    }


def build_dashboard_payload(user):
    if not hasattr(user, "profile"):
        return None

    profile = user.profile
    today = timezone.localdate()

    activity = DailyActivity.objects.filter(user=user, activity_date=today).first()
    history_today = (
        XPHistory.objects.filter(user=user, created_at__date=today).aggregate(total=Sum("amount"))["total"]
        or 0
    )
    xp_today = max(int(history_today), activity.xp_earned if activity else 0)
    goal = profile.daily_xp_goal or 100
    goal = max(goal, 1)
    progress_pct = min(100, int(round((xp_today / goal) * 100)))

    return {
        "user": {
            "full_name": user.full_name,
            "first_name": (user.full_name or "").strip().split(" ", 1)[0] or "Student",
        },
        "profile": {
            "class_label": _class_label(profile),
            "board_label": _board_label(profile),
        },
        "stats": {
            "xp_points": profile.xp_points,
            "coins": profile.coins,
            "daily_streak": profile.daily_streak,
            "longest_streak": profile.longest_streak,
            "total_study_time_minutes": profile.total_study_time_minutes,
            "total_questions_solved": profile.total_questions_solved,
            "total_chapters_completed": profile.total_chapters_completed,
        },
        "daily_goal": {
            "goal_xp": goal,
            "earned_xp": xp_today,
            "progress_percent": progress_pct,
            "remaining_xp": max(0, goal - xp_today),
        },
        "performance": {
            "week": _performance_week(user, today),
            "month": _performance_month(user, today),
        },
        "continue_learning": _recent_learning(user),
        "leaderboard": _leaderboard_top(user),
        "achievements": _achievements(user),
        "upcoming_tests": _upcoming_tests(profile),
        "daily_challenge": _daily_challenge(today),
    }