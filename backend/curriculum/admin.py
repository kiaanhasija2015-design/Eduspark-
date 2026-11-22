"""Admin configuration for curriculum app."""

from django.contrib import admin
from .models import ClassLevel, Board, ClassBoard, Subject, SubjectSubsection, Chapter


@admin.register(ClassLevel)
class ClassLevelAdmin(admin.ModelAdmin):
    list_display = ("name", "number", "emoji", "is_active")
    list_filter = ("is_active",)
    ordering = ("number",)


@admin.register(Board)
class BoardAdmin(admin.ModelAdmin):
    list_display = ("name", "full_name", "student_count", "is_active")
    list_filter = ("is_active",)


@admin.register(ClassBoard)
class ClassBoardAdmin(admin.ModelAdmin):
    list_display = ("class_level", "board", "is_active")
    list_filter = ("class_level", "board", "is_active")


class SubjectSubsectionInline(admin.TabularInline):
    model = SubjectSubsection
    extra = 1


@admin.register(Subject)
class SubjectAdmin(admin.ModelAdmin):
    list_display = ("name", "subject_type", "class_board", "total_chapters", "is_active")
    list_filter = ("subject_type", "is_active", "class_board__class_level", "class_board__board")
    search_fields = ("name",)
    inlines = [SubjectSubsectionInline]


@admin.register(Chapter)
class ChapterAdmin(admin.ModelAdmin):
    list_display = ("title", "subject", "chapter_number", "difficulty", "estimated_time_minutes")
    list_filter = ("difficulty", "subject__subject_type", "subject__class_board__class_level")
    search_fields = ("title",)
    ordering = ("subject", "order", "chapter_number")
