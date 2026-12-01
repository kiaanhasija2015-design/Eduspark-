"""Student tags shown in the app as #STU{year}{id}, for example #STU20260005."""

import re

from django.utils import timezone

from .models import User

_TAG = re.compile(r"^#?\s*STU(\d{4})(\d{1,12})\s*$", re.IGNORECASE)


def _joined_year(user):
    """Year shown on the profile, using the same local time as the API."""
    joined = user.date_joined or timezone.now()
    if timezone.is_aware(joined):
        joined = timezone.localtime(joined)
    return joined.year


def student_tag(user):
    """Match the tag rendered on the profile page."""
    return f"#STU{_joined_year(user)}{user.id:04d}"


def find_user_by_tag(raw):
    """Return (user, error_message). Error is set when the tag is missing or unknown."""
    match = _TAG.match((raw or "").strip())
    if not match:
        return None, "Enter a student tag like #STU20260005."

    year = int(match.group(1))
    user_id = int(match.group(2))
    if user_id <= 0:
        return None, "No student found with that tag."

    user = (
        User.objects.filter(pk=user_id, is_active=True)
        .select_related("profile")
        .first()
    )
    if user is None:
        return None, "No student found with that tag."

    if _joined_year(user) != year:
        return None, "No student found with that tag."
    return user, None
