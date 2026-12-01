"""Build leaderboard rows from live StudentProfile XP (and coins / streak)."""

from accounts.discoverability import is_friends_discoverable
from accounts.models import StudentProfile


def _class_label(profile):
    if profile.class_roman:
        return f"Class {profile.class_roman}"
    if profile.class_number:
        return f"Class {profile.class_number}"
    if profile.class_level_id:
        return profile.class_level.name
    return "Class not set"


def build_leaderboard(*, request_user=None, sort="xp", limit=5):
    """
    Return up to `limit` genuine student profiles, highest first.
    If fewer than `limit` qualify, return all of them.
    """
    try:
        limit = max(1, min(int(limit), 50))
    except (TypeError, ValueError):
        limit = 5

    order_field = {
        "coins": "-coins",
        "streak": "-daily_streak",
    }.get(sort, "-xp_points")

    profiles = (
        StudentProfile.objects.filter(friends_discoverable=True)
        .select_related("user", "class_level")
        .order_by(order_field, "-xp_points", "user_id")
    )

    entries = []
    for profile in profiles:
        if not is_friends_discoverable(profile.user):
            continue
        entries.append(
            {
                "rank": len(entries) + 1,
                "user_id": profile.user_id,
                "full_name": profile.user.full_name,
                "avatar_url": profile.user.avatar_url or "",
                "xp_points": profile.xp_points,
                "coins": profile.coins,
                "daily_streak": profile.daily_streak,
                "level": profile.level,
                "class_name": _class_label(profile),
                "is_current_user": bool(
                    request_user
                    and request_user.is_authenticated
                    and profile.user_id == request_user.id
                ),
            }
        )
        if len(entries) >= limit:
            break
    return entries