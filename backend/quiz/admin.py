"""Admin configuration for quiz app."""

from django.contrib import admin
from .models import Question, QuizAttempt, QuizAnswer, DailyChallenge


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = ("text_short", "question_type", "difficulty", "subject", "chapter", "is_important")
    list_filter = ("question_type", "difficulty", "is_important", "is_ai_generated")
    search_fields = ("text",)

    def text_short(self, obj):
        return obj.text[:80] + "..." if len(obj.text) > 80 else obj.text
    text_short.short_description = "Question"


@admin.register(QuizAttempt)
class QuizAttemptAdmin(admin.ModelAdmin):
    list_display = ("user", "title", "quiz_type", "score_percentage", "xp_earned", "started_at")
    list_filter = ("quiz_type", "is_completed")
    readonly_fields = ("correct_answers", "wrong_answers", "score_percentage", "xp_earned")


@admin.register(DailyChallenge)
class DailyChallengeAdmin(admin.ModelAdmin):
    list_display = ("date", "title", "xp_bonus", "is_active")
    list_filter = ("is_active",)
    filter_horizontal = ("questions",)
