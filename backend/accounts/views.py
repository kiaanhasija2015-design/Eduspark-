"""
Views for authentication, registration, profile management, and Google OAuth.
"""

import logging

from django.conf import settings
from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .models import IssuedToken, StudentProfile, User
from .serializers import (
    RegisterSerializer,
    LoginSerializer,
    GoogleLoginSerializer,
    SignupSendOtpSerializer,
    SignupVerifyOtpSerializer,
    UserSerializer,
    StudentProfileSerializer,
    UpdateProfileSerializer,
)
from .signup_email import send_signup_otp, verify_signup_otp
from .tokens import issue_db_token

logger = logging.getLogger(__name__)


def _session_payload(user, tokens, message):
    profile = getattr(user, "profile", None)
    return {
        "user": UserSerializer(user).data,
        "profile": StudentProfileSerializer(profile).data if profile else None,
        "tokens": tokens,
        "message": message,
    }


def _issue_or_error():
    def _store(user):
        try:
            return issue_db_token(user)
        except Exception:
            logger.exception("Could not store the sign-in token for %s", getattr(user, "email", "unknown"))
            return None

    return _store


_store_token = _issue_or_error()


@api_view(["POST"])
@permission_classes([AllowAny])
def signup_send_otp_view(request):
    """Email a 6-digit signup verification code (10-minute expiry)."""
    serializer = SignupSendOtpSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    email = serializer.validated_data["email"]
    try:
        send_signup_otp(email)
    except ValueError as exc:
        return Response({"email": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
    except Exception:
        logger.exception("Unexpected error sending signup OTP")
        return Response(
            {"error": "Could not send verification email."},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )
    return Response(
        {"message": "Verification code sent. Check your inbox (expires in 10 minutes)."},
        status=status.HTTP_200_OK,
    )


@api_view(["POST"])
@permission_classes([AllowAny])
def signup_verify_otp_view(request):
    """Verify the email OTP and return a token for registration."""
    serializer = SignupVerifyOtpSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    email = serializer.validated_data["email"]
    otp = serializer.validated_data["otp"]
    try:
        token = verify_signup_otp(email, otp)
    except ValueError as exc:
        return Response({"otp": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
    return Response(
        {
            "email_verification_token": token,
            "expires_in_minutes": 30,
            "message": "Email verified. You can finish signing up.",
        },
        status=status.HTTP_200_OK,
    )


@api_view(["POST"])
@permission_classes([AllowAny])
def register_view(request):
    """Register a new user account and store a 48-hour session token."""
    serializer = RegisterSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    user = serializer.save()
    tokens = _store_token(user)
    if not tokens:
        user.delete()
        return Response(
            {"error": "We could not save your session. Please try signing up again."},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )
    return Response(
        _session_payload(user, tokens, "Welcome to EduSpark. Your account is ready."),
        status=status.HTTP_201_CREATED,
    )


@api_view(["POST"])
@permission_classes([AllowAny])
def login_view(request):
    """Login with email and password, then store a new session token."""
    serializer = LoginSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    user = serializer.validated_data["user"]
    tokens = _store_token(user)
    if not tokens:
        return Response(
            {"error": "We could not save your session. Please try signing in again."},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    if hasattr(user, "profile"):
        user.profile.update_streak()

    return Response(_session_payload(user, tokens, "Signed in."))


@api_view(["POST"])
@permission_classes([AllowAny])
def google_login_view(request):
    """Login or register via Google OAuth."""
    serializer = GoogleLoginSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    token = serializer.validated_data["token"]

    try:
        from google.oauth2 import id_token
        from google.auth.transport import requests as google_requests

        client_id = getattr(settings, "GOOGLE_CLIENT_ID", "") or ""
        if not client_id:
            return Response(
                {"error": "Google Sign-In is not configured. Set GOOGLE_CLIENT_ID in the server environment."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        idinfo = id_token.verify_oauth2_token(
            token,
            google_requests.Request(),
            client_id,
            clock_skew_in_seconds=60,
        )

        email = idinfo.get("email")
        if not email:
            return Response({"error": "Google account did not include an email address."}, status=status.HTTP_400_BAD_REQUEST)

        name = idinfo.get("name", "") or email.split("@")[0]
        google_id = idinfo.get("sub", "")
        picture = idinfo.get("picture", "")

        user, created = User.objects.get_or_create(
            email=email,
            defaults={
                "full_name": name,
                "google_id": google_id,
                "avatar_url": picture,
                "is_email_verified": True,
            },
        )

        if created:
            user.set_unusable_password()
            user.save()
            StudentProfile.objects.create(user=user)
        else:
            changed = False
            if google_id and user.google_id != google_id:
                user.google_id = google_id
                changed = True
            if picture and user.avatar_url != picture:
                user.avatar_url = picture
                changed = True
            if name and not user.full_name:
                user.full_name = name
                changed = True
            if not user.is_email_verified:
                user.is_email_verified = True
                changed = True
            if changed:
                user.save()
            if not hasattr(user, "profile"):
                StudentProfile.objects.create(user=user)

        tokens = _store_token(user)
        if not tokens:
            return Response(
                {"error": "We could not save your Google session. Please try again."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        if hasattr(user, "profile"):
            user.profile.update_streak()

        message = "Welcome to EduSpark." if created else "Signed in with Google."
        return Response(_session_payload(user, tokens, message))
    except Exception as e:
        return Response(
            {"error": f"Invalid Google token: {str(e)}"},
            status=status.HTTP_400_BAD_REQUEST,
        )


@api_view(["GET"])
@permission_classes([AllowAny])
def google_config_view(request):
    """Public Google client ID for the Sign in with Google button."""
    client_id = getattr(settings, "GOOGLE_CLIENT_ID", "") or ""
    return Response(
        {
            "enabled": bool(client_id),
            "client_id": client_id,
        }
    )


@api_view(["GET", "PUT"])
@permission_classes([IsAuthenticated])
def me_view(request):
    """Get or update the current user's profile."""
    user = request.user

    if request.method == "GET":
        user_data = UserSerializer(user).data
        profile_data = None
        if hasattr(user, "profile"):
            profile_data = StudentProfileSerializer(user.profile).data
        return Response({"user": user_data, "profile": profile_data})

    # PUT - update profile
    serializer = UpdateProfileSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    if "full_name" in data:
        user.full_name = data["full_name"]
    if "avatar_url" in data:
        user.avatar_url = data["avatar_url"]
    user.save()

    if hasattr(user, "profile"):
        profile = user.profile
        if "class_level_id" in data:
            profile.class_level_id = data["class_level_id"]
        if "board_id" in data:
            profile.board_id = data["board_id"]
        profile.save()

    user_data = UserSerializer(user).data
    profile_data = StudentProfileSerializer(user.profile).data if hasattr(user, "profile") else None
    return Response({"user": user_data, "profile": profile_data})


def _bearer_token(request):
    header = request.META.get("HTTP_AUTHORIZATION", "")
    if not header.lower().startswith("bearer "):
        return ""
    return header.split(" ", 1)[1].strip()


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def session_view(request):
    """Return the current user when the presented JWT exists in the database."""
    token = _bearer_token(request)
    record = IssuedToken.objects.filter(
        token=token,
        user=request.user,
        is_active=True,
        expires_at__gt=timezone.now(),
    ).first()
    if record is None:
        return Response(
            {"error": "This session is not recognised. Please sign in again."},
            status=status.HTTP_401_UNAUTHORIZED,
        )
    profile = getattr(request.user, "profile", None)
    return Response(
        {
            "user": UserSerializer(request.user).data,
            "profile": StudentProfileSerializer(profile).data if profile else None,
            "expires_at": record.expires_at.isoformat(),
        }
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def logout_view(request):
    """Revoke the current JWT so it can no longer be used."""
    token = _bearer_token(request)
    if not token:
        return Response(
            {"error": "No sign-in token was provided."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    updated = IssuedToken.objects.filter(
        token=token,
        user=request.user,
        is_active=True,
    ).update(is_active=False, revoked_at=timezone.now())
    if not updated:
        return Response(
            {"error": "This session is not in our records."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    return Response({"message": "Signed out."})
