"""Serializers for content, resources, notes, and progress."""

from rest_framework import serializers
from .models import (
    ContentBlock,
    Resource,
    SavedNote,
    UserChapterSectionProgress,
    UserProgress,
    UserSubjectProgress,
)


class ContentBlockSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContentBlock
        fields = ["id", "content_type", "title", "body", "image_url", "order"]


class ResourceSerializer(serializers.ModelSerializer):
    class Meta:
        model = Resource
        fields = ["id", "resource_type", "title", "description", "url", "file_path", "icon", "order"]


class SavedNoteSerializer(serializers.ModelSerializer):
    chapter_title = serializers.CharField(source="chapter.title", read_only=True, default=None)

    class Meta:
        model = SavedNote
        fields = ["id", "title", "content", "chapter", "chapter_title", "is_ai_generated", "created_at", "updated_at"]
        read_only_fields = ["is_ai_generated", "created_at", "updated_at"]


class CreateNoteSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=200)
    content = serializers.CharField()
    chapter_id = serializers.IntegerField(required=False)


class UserSubjectProgressSerializer(serializers.ModelSerializer):
    subject_name = serializers.CharField(source="subject.name", read_only=True)
    subject_id = serializers.IntegerField(source="subject.id", read_only=True)

    class Meta:
        model = UserSubjectProgress
        fields = [
            "id",
            "subject_id",
            "subject_name",
            "progress_percentage",
            "is_marked_done",
            "marked_at",
            "last_updated",
        ]


class UserChapterSectionProgressSerializer(serializers.ModelSerializer):
    chapter_title = serializers.CharField(source="chapter.title", read_only=True)
    chapter_number = serializers.IntegerField(source="chapter.chapter_number", read_only=True)

    class Meta:
        model = UserChapterSectionProgress
        fields = [
            "id",
            "chapter",
            "chapter_title",
            "chapter_number",
            "section",
            "is_marked_done",
            "marked_at",
            "last_updated",
        ]


class UserProgressSerializer(serializers.ModelSerializer):
    chapter_title = serializers.CharField(source="chapter.title", read_only=True)
    subject_name = serializers.CharField(source="chapter.subject.name", read_only=True)

    class Meta:
        model = UserProgress
        fields = [
            "id", "chapter", "chapter_title", "subject_name",
            "is_completed", "progress_percentage", "time_spent_minutes",
            "last_accessed", "completed_at",
        ]
