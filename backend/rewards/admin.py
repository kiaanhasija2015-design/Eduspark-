"""Admin configuration for rewards app."""

from django.contrib import admin
from .models import Badge, DailyActivity, UserBadge, XPHistory


@admin.register(Badge)
class BadgeAdmin(admin.ModelAdmin):
    list_display = ("name", "icon", "badge_type", "xp_required", "is_active")
    list_filter = ("badge_type", "is_active")


@admin.register(UserBadge)
class UserBadgeAdmin(admin.ModelAdmin):
    list_display = ("user", "badge", "earned_at")
    list_filter = ("badge",)


@admin.register(DailyActivity)
class DailyActivityAdmin(admin.ModelAdmin):
    list_display = ("user", "activity_date", "xp_earned", "study_minutes")
    list_filter = ("activity_date",)
    search_fields = ("user__email", "user__full_name")


@admin.register(XPHistory)
class XPHistoryAdmin(admin.ModelAdmin):
    list_display = ("user", "amount", "source", "description", "created_at")
    list_filter = ("source",)
    search_fields = ("user__email",)
