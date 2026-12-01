"""Which student accounts can appear in Friends search and be added."""

from .models import StudentProfile, User

# Demo accounts created by seed_data (not real sign-ups).
_DEMO_EMAILS = frozenset(
    {
        "admin@eduspark.com",
        "student@eduspark.com",
    }
)


def is_friends_discoverable(user: User) -> bool:
    """Only students who completed a real sign-up (or Google) are searchable."""
    if not user or not user.is_active:
        return False
    if user.role != "student" or user.is_staff or user.is_superuser:
        return False
    email = (user.email or "").strip().lower()
    if email in _DEMO_EMAILS:
        return False
    try:
        profile: StudentProfile = user.profile
    except StudentProfile.DoesNotExist:
        return False
    if not profile.friends_discoverable:
        return False
    if len((profile.bio or "").strip()) < 8:
        return False
    return bool(user.is_email_verified or user.google_id)