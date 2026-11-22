"""Admin configuration for the exams app."""

from django.contrib import admin
from .models import MockTest, ExamAttempt, SamplePaper


@admin.register(MockTest)
class MockTestAdmin(admin.ModelAdmin):
    list_display = ("title", "class_level", "board", "subject", "duration_minutes", "total_marks", "is_active")
    list_filter = ("class_level", "board", "subject", "is_active")
    search_fields = ("title", "description")
    filter_horizontal = ("questions",)


@admin.register(ExamAttempt)
class ExamAttemptAdmin(admin.ModelAdmin):
    list_display = ("user", "mock_test", "marks_obtained", "score_percentage", "is_passed", "started_at", "is_completed")
    list_filter = ("is_passed", "is_completed", "started_at")
    search_fields = ("user__full_name", "user__email", "mock_test__title")


@admin.register(SamplePaper)
class SamplePaperAdmin(admin.ModelAdmin):
    list_display = ("title", "class_level", "board", "subject", "year", "paper_type")
    list_filter = ("class_level", "board", "subject", "year", "paper_type")
    search_fields = ("title", "description")
