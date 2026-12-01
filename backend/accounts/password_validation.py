"""Password strength rules shared with Django's AUTH_PASSWORD_VALIDATORS."""

import re

from django.core.exceptions import ValidationError

_SPECIAL = re.compile(r"[!@#$%^&*()_+\-=\[\]{};':\"\\|,.<>\/?`~]")


def password_strength_error(password: str) -> str | None:
    """Return a user-facing error message, or None if the password is strong enough."""
    missing: list[str] = []
    if len(password) < 8:
        missing.append("at least 8 characters")
    if not re.search(r"[A-Z]", password):
        missing.append("one uppercase letter")
    if not re.search(r"[a-z]", password):
        missing.append("one lowercase letter")
    if not re.search(r"\d", password):
        missing.append("one number")
    if not _SPECIAL.search(password):
        missing.append("one special character")
    if not missing:
        return None
    if len(missing) == 1:
        return f"Password must include {missing[0]}."
    return f"Password must include {', '.join(missing[:-1])}, and {missing[-1]}."


class PasswordComplexityValidator:
    """Require uppercase, lowercase, digit, and special character."""

    def validate(self, password, user=None):
        message = password_strength_error(password)
        if message:
            raise ValidationError(message, code="password_too_weak")

    def get_help_text(self):
        return (
            "Your password must be at least 8 characters and include an uppercase "
            "letter, a lowercase letter, a number, and a special character."
        )