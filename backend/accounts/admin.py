"""Admin configuration for accounts app."""

from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import Friendship, IssuedToken, User, StudentProfile


class StudentProfileInline(admin.StackedInline):
    model = StudentProfile
    can_delete = False
    verbose_name_plural = "Student Profile"
    readonly_fields = ("xp_points", "coins", "level", "daily_streak", "longest_streak")


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ("email", "full_name", "role", "is_active", "date_joined")
    list_filter = ("role", "is_active", "is_staff")
    search_fields = ("email", "full_name")
    ordering = ("-date_joined",)
    inlines = [StudentProfileInline]

    fieldsets = (
        (None, {"fields": ("email", "password")}),
        ("Personal Info", {"fields": ("full_name", "role", "avatar_url", "google_id")}),
        ("Permissions", {"fields": ("is_active", "is_staff", "is_superuser", "is_email_verified")}),
        ("Important Dates", {"fields": ("date_joined", "last_login")}),
    )
    add_fieldsets = (
        (None, {
            "classes": ("wide",),
            "fields": ("email", "full_name", "password1", "password2", "role"),
        }),
    )


@admin.register(StudentProfile)
class StudentProfileAdmin(admin.ModelAdmin):
    list_display = (
        "user",
        "class_roman",
        "board_code",
        "stream",
        "favourite_subject",
        "level",
        "daily_streak",
    )
    list_filter = ("class_number", "board_code", "stream", "level")
    search_fields = ("user__email", "user__full_name", "bio", "favourite_subject")
    readonly_fields = ("xp_points", "coins", "level", "daily_streak", "longest_streak")


@admin.register(Friendship)
class FriendshipAdmin(admin.ModelAdmin):
    list_display = ("user", "friend", "created_at")
    search_fields = ("user__email", "user__full_name", "friend__email", "friend__full_name")
    autocomplete_fields = ("user", "friend")


@admin.register(IssuedToken)
class IssuedTokenAdmin(admin.ModelAdmin):
    list_display = ("user", "jti", "is_active", "expires_at", "created_at")
    list_filter = ("is_active",)
    search_fields = ("user__email", "jti")
    readonly_fields = ("user", "jti", "token", "expires_at", "created_at", "revoked_at")
