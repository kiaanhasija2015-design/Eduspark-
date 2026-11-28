"""Issue a 48-hour JWT and persist it so later requests can be checked."""

from datetime import datetime, timezone as dt_timezone

from rest_framework_simplejwt.tokens import RefreshToken

from .models import IssuedToken


def issue_db_token(user):
    """Create an access token, save it, and confirm the row was written."""
    refresh = RefreshToken.for_user(user)
    access = refresh.access_token
    token_str = str(access)
    expires_at = datetime.fromtimestamp(int(access["exp"]), tz=dt_timezone.utc)
    record = IssuedToken.objects.create(
        user=user,
        jti=str(access["jti"]),
        token=token_str,
        expires_at=expires_at,
    )
    saved = IssuedToken.objects.filter(
        pk=record.pk,
        token=token_str,
        jti=record.jti,
        is_active=True,
    ).exists()
    if not saved:
        raise RuntimeError("Issued token was not stored.")
    return {
        "access": token_str,
        "expires_at": expires_at.isoformat(),
    }
