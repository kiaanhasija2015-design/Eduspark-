"""JWT authentication that only accepts tokens stored in the database."""

from django.utils import timezone
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import InvalidToken

from .models import IssuedToken


def _failure_message(exc):
    detail = getattr(exc, "detail", None)
    messages = []
    if isinstance(detail, dict):
        for item in detail.get("messages", []):
            if isinstance(item, dict) and item.get("message"):
                messages.append(str(item["message"]))
    text = " ".join(messages).lower()
    if "expired" in text:
        return "Your session expired after 48 hours. Please sign in again."
    return "This sign-in token is invalid. Please sign in again."


class DatabaseJWTAuthentication(JWTAuthentication):
    """Accept a Bearer token only when that exact JWT is an active database row."""

    def get_validated_token(self, raw_token):
        try:
            return super().get_validated_token(raw_token)
        except InvalidToken as exc:
            raise AuthenticationFailed(_failure_message(exc)) from exc

    def authenticate(self, request):
        header = self.get_header(request)
        if header is None:
            return None

        raw_token = self.get_raw_token(header)
        if raw_token is None:
            raise AuthenticationFailed("This sign-in token is invalid. Please sign in again.")

        validated = self.get_validated_token(raw_token)
        user = self.get_user(validated)
        token_str = raw_token.decode("utf-8") if isinstance(raw_token, bytes) else str(raw_token)
        known = IssuedToken.objects.filter(
            jti=validated.get("jti"),
            token=token_str,
            user=user,
            is_active=True,
            expires_at__gt=timezone.now(),
        ).exists()
        if not known:
            raise AuthenticationFailed("This session is not recognised. Please sign in again.")
        return user, validated
