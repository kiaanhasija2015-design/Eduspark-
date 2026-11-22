"""Serializers for rewards."""

from rest_framework import serializers
from .models import Badge, UserBadge, XPHistory
from accounts.serializers import UserSerializer


class BadgeSerializer(serializers.ModelSerializer):
    is_earned = serializers.SerializerMethodField()
    earned_at = serializers.SerializerMethodField()

    class Meta:
        model = Badge
        fields = ["id", "name", "icon", "description", "criteria", "badge_type", "color", "is_earned", "earned_at"]

    def get_is_earned(self, obj):
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            return UserBadge.objects.filter(user=request.user, badge=obj).exists()
        return False

    def get_earned_at(self, obj):
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            ub = UserBadge.objects.filter(user=request.user, badge=obj).first()
            return ub.earned_at if ub else None
        return None


class XPHistorySerializer(serializers.ModelSerializer):
    class Meta:
        model = XPHistory
        fields = ["id", "amount", "source", "description", "created_at"]


class LeaderboardEntrySerializer(serializers.Serializer):
    rank = serializers.IntegerField()
    user_id = serializers.IntegerField()
    full_name = serializers.CharField()
    avatar_url = serializers.CharField(allow_blank=True)
    xp_points = serializers.IntegerField()
    coins = serializers.IntegerField()
    daily_streak = serializers.IntegerField()
    level = serializers.IntegerField()
    class_name = serializers.CharField(allow_null=True)
    is_current_user = serializers.BooleanField()
