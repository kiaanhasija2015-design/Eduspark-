"""Admin configuration for AI tutor app."""

from django.contrib import admin
from .models import ChatSession, ChatMessage


class ChatMessageInline(admin.TabularInline):
    model = ChatMessage
    extra = 0
    readonly_fields = ("role", "content", "timestamp")


@admin.register(ChatSession)
class ChatSessionAdmin(admin.ModelAdmin):
    list_display = ("title", "user", "subject_context", "is_pinned", "updated_at")
    list_filter = ("is_pinned", "subject_context")
    search_fields = ("title", "user__email")
    inlines = [ChatMessageInline]
