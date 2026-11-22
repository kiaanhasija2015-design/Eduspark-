"""Admin configuration for accounts app."""

from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import User, StudentProfile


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
    list_display = ("user", "class_level", "board", "xp_points", "level", "daily_streak")
    list_filter = ("class_level", "board", "level")
    search_fields = ("user__email", "user__full_name")
    readonly_fields = ("xp_points", "coins", "level", "daily_streak", "longest_streak")
