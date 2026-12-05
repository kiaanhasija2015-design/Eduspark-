"""Award XP with history and daily rollups used on the dashboard."""

from django.db.models import F
from django.utils import timezone

from .models import DailyActivity, XPHistory


def _today():
    return timezone.localdate()


def bump_daily_activity(user, *, xp: int = 0, study_minutes: int = 0):
    """Keep per-day XP and study minutes for goals and performance charts."""
    if xp <= 0 and study_minutes <= 0:
        return
    day = _today()
    row, created = DailyActivity.objects.get_or_create(
        user=user,
        activity_date=day,
        defaults={"xp_earned": 0, "study_minutes": 0},
    )
    updates = {}
    if xp > 0:
        updates["xp_earned"] = F("xp_earned") + xp
    if study_minutes > 0:
        updates["study_minutes"] = F("study_minutes") + study_minutes
    if updates:
        DailyActivity.objects.filter(pk=row.pk).update(**updates)


def award_xp(user, amount: int, source: str, description: str = ""):
    """Add XP to the profile, append history, and update today's rollup."""
    amount = int(amount or 0)
    if amount <= 0:
        return
    if not hasattr(user, "profile"):
        return

    user.profile.add_xp(amount)
    XPHistory.objects.create(
        user=user,
        amount=amount,
        source=source,
        description=description or source,
    )
    bump_daily_activity(user, xp=amount)
    user.profile.update_streak()


def record_study_minutes(user, minutes: int):
    minutes = int(minutes or 0)
    if minutes <= 0 or not hasattr(user, "profile"):
        return
    user.profile.total_study_time_minutes += minutes
    user.profile.save(update_fields=["total_study_time_minutes"])
    bump_daily_activity(user, study_minutes=minutes)