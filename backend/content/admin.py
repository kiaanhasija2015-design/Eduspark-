"""Admin configuration for content app."""

from django.contrib import admin
from .models import ContentBlock, Resource, SavedNote, UserProgress


@admin.register(ContentBlock)
class ContentBlockAdmin(admin.ModelAdmin):
    list_display = ("title", "content_type", "chapter", "order")
    list_filter = ("content_type",)
    search_fields = ("title", "body")


@admin.register(Resource)
class ResourceAdmin(admin.ModelAdmin):
    list_display = ("title", "resource_type", "chapter", "order")
    list_filter = ("resource_type",)
    search_fields = ("title",)


@admin.register(SavedNote)
class SavedNoteAdmin(admin.ModelAdmin):
    list_display = ("title", "user", "chapter", "is_ai_generated", "updated_at")
    list_filter = ("is_ai_generated",)
    search_fields = ("title", "content")


@admin.register(UserProgress)
class UserProgressAdmin(admin.ModelAdmin):
    list_display = ("user", "chapter", "progress_percentage", "is_completed", "last_accessed")
    list_filter = ("is_completed",)
