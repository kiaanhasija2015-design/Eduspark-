"""Models for AI chat sessions and messages."""

from django.db import models
from django.conf import settings


class ChatSession(models.Model):
    """A conversation session with the AI tutor."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="chat_sessions"
    )
    title = models.CharField(max_length=200, default="New Chat")
    subject_context = models.CharField(max_length=50, blank=True, default="")
    is_pinned = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "chat_sessions"
        ordering = ["-updated_at"]
        verbose_name = "Chat Session"

    def __str__(self):
        return f"{self.user.full_name}: {self.title}"


class ChatMessage(models.Model):
    """Individual messages within a chat session."""

    ROLE_CHOICES = [
        ("user", "User"),
        ("ai", "AI Assistant"),
    ]

    session = models.ForeignKey(
        ChatSession, on_delete=models.CASCADE, related_name="messages"
    )
    role = models.CharField(max_length=10, choices=ROLE_CHOICES)
    content = models.TextField()
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "chat_messages"
        ordering = ["timestamp"]
        verbose_name = "Chat Message"

    def __str__(self):
        return f"[{self.role}] {self.content[:60]}..."
