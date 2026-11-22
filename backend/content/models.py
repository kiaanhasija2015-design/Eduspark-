"""
Models for chapter content: explanations, formulas, resources, and saved notes.
"""

from django.db import models
from django.conf import settings


class ContentBlock(models.Model):
    """Rich content blocks within a chapter (explanations, diagrams, formulas, examples)."""

    CONTENT_TYPES = [
        ("explanation", "Chapter Explanation"),
        ("diagram", "Diagram"),
        ("definition", "Definition"),
        ("formula", "Important Formula"),
        ("example", "Real-life Example"),
        ("summary", "Quick Summary"),
        ("key_point", "Key Point"),
    ]

    chapter = models.ForeignKey(
        "curriculum.Chapter", on_delete=models.CASCADE, related_name="content_blocks"
    )
    content_type = models.CharField(max_length=20, choices=CONTENT_TYPES)
    title = models.CharField(max_length=200)
    body = models.TextField()  # Supports markdown
    image_url = models.URLField(blank=True, default="")
    order = models.PositiveSmallIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "content_blocks"
        ordering = ["order"]
        verbose_name = "Content Block"

    def __str__(self):
        return f"[{self.content_type}] {self.title}"


class Resource(models.Model):
    """Learning resources linked to chapters (PDFs, animations, worksheets, references)."""

    RESOURCE_TYPES = [
        ("pdf", "PDF Notes"),
        ("animation", "Animation"),
        ("worksheet", "Practice Worksheet"),
        ("website", "Recommended Website"),
        ("book", "NCERT/NCF/Board Book"),
        ("video", "Video"),
    ]

    chapter = models.ForeignKey(
        "curriculum.Chapter", on_delete=models.CASCADE, related_name="resources"
    )
    resource_type = models.CharField(max_length=20, choices=RESOURCE_TYPES)
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, default="")
    url = models.URLField(blank=True, default="")
    file_path = models.CharField(max_length=500, blank=True, default="")
    icon = models.CharField(max_length=10, default="📄")
    order = models.PositiveSmallIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "resources"
        ordering = ["order"]
        verbose_name = "Resource"

    def __str__(self):
        return f"[{self.resource_type}] {self.title}"


class SavedNote(models.Model):
    """User-saved notes linked to chapters."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="saved_notes"
    )
    chapter = models.ForeignKey(
        "curriculum.Chapter",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="saved_notes",
    )
    title = models.CharField(max_length=200)
    content = models.TextField()
    is_ai_generated = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "saved_notes"
        ordering = ["-updated_at"]
        verbose_name = "Saved Note"

    def __str__(self):
        return f"{self.user.full_name}: {self.title}"


class UserProgress(models.Model):
    """Tracks user progress through chapters."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="progress"
    )
    chapter = models.ForeignKey(
        "curriculum.Chapter", on_delete=models.CASCADE, related_name="user_progress"
    )
    is_completed = models.BooleanField(default=False)
    progress_percentage = models.PositiveSmallIntegerField(default=0)
    time_spent_minutes = models.PositiveIntegerField(default=0)
    last_accessed = models.DateTimeField(auto_now=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "user_progress"
        unique_together = ("user", "chapter")
        verbose_name = "User Progress"

    def __str__(self):
        return f"{self.user.full_name} - {self.chapter.title}: {self.progress_percentage}%"
