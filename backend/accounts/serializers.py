"""
Serializers for user authentication, registration, and profile management.
"""

from rest_framework import serializers
from django.contrib.auth import authenticate
from .models import User, StudentProfile


class RegisterSerializer(serializers.ModelSerializer):
    """Serializer for new user registration."""

    password = serializers.CharField(write_only=True, min_length=8)
    password_confirm = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ["email", "full_name", "password", "password_confirm", "role"]

    def validate(self, data):
        if data["password"] != data["password_confirm"]:
            raise serializers.ValidationError({"password_confirm": "Passwords do not match."})
        return data

    def create(self, validated_data):
        validated_data.pop("password_confirm")
        user = User.objects.create_user(**validated_data)
        # Auto-create student profile
        if user.role == "student":
            StudentProfile.objects.create(user=user)
        return user


class LoginSerializer(serializers.Serializer):
    """Serializer for email/password login."""

    email = serializers.EmailField()
    password = serializers.CharField()

    def validate(self, data):
        user = authenticate(email=data["email"], password=data["password"])
        if not user:
            raise serializers.ValidationError("Invalid email or password.")
        if not user.is_active:
            raise serializers.ValidationError("Account is disabled.")
        data["user"] = user
        return data


class GoogleLoginSerializer(serializers.Serializer):
    """Serializer for Google OAuth login."""

    token = serializers.CharField()


class UserSerializer(serializers.ModelSerializer):
    """Serializer for user details."""

    class Meta:
        model = User
        fields = [
            "id", "email", "full_name", "role", "avatar_url",
            "is_email_verified", "date_joined",
        ]
        read_only_fields = ["id", "email", "date_joined"]


class StudentProfileSerializer(serializers.ModelSerializer):
    """Serializer for student profile with gamification stats."""

    user = UserSerializer(read_only=True)
    class_name = serializers.CharField(source="class_level.name", read_only=True, default=None)
    board_name = serializers.CharField(source="board.name", read_only=True, default=None)

    class Meta:
        model = StudentProfile
        fields = [
            "id", "user", "class_name", "board_name",
            "xp_points", "coins", "level", "daily_streak",
            "longest_streak", "total_study_time_minutes",
            "total_questions_solved", "total_chapters_completed",
            "created_at", "updated_at",
        ]
        read_only_fields = [
            "xp_points", "coins", "level", "daily_streak",
            "longest_streak", "total_study_time_minutes",
            "total_questions_solved", "total_chapters_completed",
        ]


class UpdateProfileSerializer(serializers.Serializer):
    """Serializer for updating user profile and academic info."""

    full_name = serializers.CharField(required=False)
    avatar_url = serializers.URLField(required=False, allow_blank=True)
    class_level_id = serializers.IntegerField(required=False)
    board_id = serializers.IntegerField(required=False)
