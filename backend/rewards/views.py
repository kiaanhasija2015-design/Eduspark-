"""Views for rewards, badges, leaderboard, and daily streak claims."""

from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response

from accounts.models import StudentProfile
from .models import Badge, UserBadge, XPHistory
from .serializers import BadgeSerializer, XPHistorySerializer, LeaderboardEntrySerializer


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
    """Get top students leaderboard."""
    sort_by = request.query_params.get("sort", "xp")
    period = request.query_params.get("period", "all")

    profiles = StudentProfile.objects.select_related(
        "user", "class_level"
    ).order_by("-xp_points")[:50]

    if sort_by == "coins":
        profiles = profiles.order_by("-coins")
    elif sort_by == "streak":
        profiles = profiles.order_by("-daily_streak")

    entries = []
    for i, profile in enumerate(profiles, 1):
        entries.append({
            "rank": i,
            "user_id": profile.user.id,
            "full_name": profile.user.full_name,
            "avatar_url": profile.user.avatar_url,
            "xp_points": profile.xp_points,
            "coins": profile.coins,
            "daily_streak": profile.daily_streak,
            "level": profile.level,
            "class_name": profile.class_level.name if profile.class_level else None,
            "is_current_user": (
                request.user.is_authenticated and profile.user_id == request.user.id
            ),
        })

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

    profile.add_xp(xp_reward)
    profile.coins += coin_reward
    profile.save(update_fields=["coins"])

    # Log XP
    XPHistory.objects.create(
        user=request.user,
        amount=xp_reward,
        source="streak",
        description=f"Day {profile.daily_streak} streak bonus",
    )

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
