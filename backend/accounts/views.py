"""
Views for authentication, registration, profile management, and Google OAuth.
"""

from rest_framework import status, generics
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.tokens import RefreshToken
from django.conf import settings

from .models import User, StudentProfile
from .serializers import (
    RegisterSerializer,
    LoginSerializer,
    GoogleLoginSerializer,
    UserSerializer,
    StudentProfileSerializer,
    UpdateProfileSerializer,
)


def get_tokens_for_user(user):
    """Generate JWT tokens for a user."""
    refresh = RefreshToken.for_user(user)
    return {
        "refresh": str(refresh),
        "access": str(refresh.access_token),
    }


@api_view(["POST"])
@permission_classes([AllowAny])
def register_view(request):
    """Register a new user account."""
    serializer = RegisterSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    user = serializer.save()
    tokens = get_tokens_for_user(user)
    return Response(
        {
            "user": UserSerializer(user).data,
            "tokens": tokens,
            "message": "Registration successful!",
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["POST"])
@permission_classes([AllowAny])
def login_view(request):
    """Login with email and password."""
    serializer = LoginSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    user = serializer.validated_data["user"]
    tokens = get_tokens_for_user(user)

    # Update streak on login
    if hasattr(user, "profile"):
        user.profile.update_streak()

    return Response(
        {
            "user": UserSerializer(user).data,
            "tokens": tokens,
        }
    )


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

        idinfo = id_token.verify_oauth2_token(
            token,
            google_requests.Request(),
            settings.GOOGLE_CLIENT_ID if hasattr(settings, "GOOGLE_CLIENT_ID") else None,
        )

        email = idinfo.get("email")
        name = idinfo.get("name", "")
        google_id = idinfo.get("sub", "")
        picture = idinfo.get("picture", "")

        # Get or create user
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

        tokens = get_tokens_for_user(user)
        return Response(
            {
                "user": UserSerializer(user).data,
                "tokens": tokens,
                "is_new_user": created,
            }
        )
    except Exception as e:
        return Response(
            {"error": f"Invalid Google token: {str(e)}"},
            status=status.HTTP_400_BAD_REQUEST,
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


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def logout_view(request):
    """Logout by blacklisting the refresh token."""
    try:
        refresh_token = request.data.get("refresh")
        if refresh_token:
            token = RefreshToken(refresh_token)
            token.blacklist()
        return Response({"message": "Logged out successfully."})
    except Exception:
        return Response(
            {"error": "Invalid token."},
            status=status.HTTP_400_BAD_REQUEST,
        )
