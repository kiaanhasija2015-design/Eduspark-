"""Views for rewards, badges, leaderboard, and daily streak claims."""

from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response

from .dashboard import build_dashboard_payload
from .leaderboard_query import build_leaderboard
from .models import Badge, XPHistory
from .serializers import BadgeSerializer, XPHistorySerializer, LeaderboardEntrySerializer
from .xp_utils import award_xp


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def dashboard(request):
    """Live dashboard: stats, goals, performance, learning, and widgets."""
    payload = build_dashboard_payload(request.user)
    if payload is None:
        return Response({"error": "No profile found"}, status=status.HTTP_404_NOT_FOUND)
    return Response(payload)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def user_stats(request):
    """Get current user's gamification stats."""
    if not hasattr(request.user, "profile"):
        return Response({"error": "No profile found"}, status=status.HTTP_404_NOT_FOUND)

    profile = request.user.profile
    return Response({
        "xp_points": profile.xp_points,
        "coins": profile.coins,
        "level": profile.level,
        "daily_streak": profile.daily_streak,
        "longest_streak": profile.longest_streak,
        "total_study_time_minutes": profile.total_study_time_minutes,
        "total_questions_solved": profile.total_questions_solved,
        "total_chapters_completed": profile.total_chapters_completed,
        "daily_xp_goal": profile.daily_xp_goal,
        "xp_to_next_level": 1000 - (profile.xp_points % 1000),
    })


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def badge_list(request):
    """Get all badges with earned status for current user."""
    badges = Badge.objects.filter(is_active=True)
    serializer = BadgeSerializer(badges, many=True, context={"request": request})
    return Response(serializer.data)


@api_view(["GET"])
@permission_classes([AllowAny])
def leaderboard(request):
    """Get top students by live profile stats (default top 5, max 50)."""
    sort_by = request.query_params.get("sort", "xp")
    limit = request.query_params.get("limit", "5")
    entries = build_leaderboard(
        request_user=request.user,
        sort=sort_by,
        limit=limit,
    )
    serializer = LeaderboardEntrySerializer(entries, many=True)
    return Response(serializer.data)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def claim_daily_reward(request):
    """Claim daily streak reward."""
    if not hasattr(request.user, "profile"):
        return Response({"error": "No profile found"}, status=status.HTTP_404_NOT_FOUND)

    profile = request.user.profile
    today = timezone.now().date()

    if profile.last_activity_date == today:
        return Response(
            {"message": "Daily reward already claimed today."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    profile.update_streak()

    # Streak-based rewards
    xp_reward = 10 * min(profile.daily_streak, 10)  # Max 100 XP for 10+ day streak
    coin_reward = 5 * min(profile.daily_streak, 10)

    award_xp(
        request.user,
        xp_reward,
        "streak",
        f"Day {profile.daily_streak} streak bonus",
    )
    profile.coins += coin_reward
    profile.save(update_fields=["coins"])

    return Response({
        "message": f"Day {profile.daily_streak} streak! 🔥",
        "xp_earned": xp_reward,
        "coins_earned": coin_reward,
        "daily_streak": profile.daily_streak,
    })


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def xp_history(request):
    """Get user's XP earning history."""
    history = XPHistory.objects.filter(user=request.user)[:50]
    serializer = XPHistorySerializer(history, many=True)
    return Response(serializer.data)
