"""Serializers for curriculum data."""

from rest_framework import serializers
from .models import ClassLevel, Board, ClassBoard, Subject, SubjectSubsection, Chapter


class ClassLevelSerializer(serializers.ModelSerializer):
    boards = serializers.SerializerMethodField()

    class Meta:
        model = ClassLevel
        fields = ["id", "number", "name", "emoji", "color", "bg_color", "boards"]

    def get_boards(self, obj):
        board_names = obj.class_boards.filter(is_active=True).values_list(
            "board__name", flat=True
        )
        return " · ".join(board_names)


class BoardSerializer(serializers.ModelSerializer):
    class Meta:
        model = Board
        fields = [
            "id", "name", "full_name", "description", "emoji",
            "color", "gradient", "student_count",
        ]


class SubjectSubsectionSerializer(serializers.ModelSerializer):
    class Meta:
        model = SubjectSubsection
        fields = ["id", "name", "icon", "description", "order"]


class ChapterSerializer(serializers.ModelSerializer):
    subsection_name = serializers.CharField(
        source="subsection.name", read_only=True, default=None
    )

    class Meta:
        model = Chapter
        fields = [
            "id", "title", "description", "chapter_number",
            "difficulty", "estimated_time_minutes", "subsection_name", "order",
        ]


class SubjectSerializer(serializers.ModelSerializer):
    subsections = SubjectSubsectionSerializer(many=True, read_only=True)
    class_name = serializers.CharField(
        source="class_board.class_level.name", read_only=True
    )
    board_name = serializers.CharField(
        source="class_board.board.name", read_only=True
    )

    class Meta:
        model = Subject
        fields = [
            "id", "name", "subject_type", "icon", "color", "gradient",
            "description", "total_chapters", "class_name", "board_name",
            "subsections", "order",
        ]


class SubjectDetailSerializer(SubjectSerializer):
    """Subject with chapters included."""
    chapters = ChapterSerializer(many=True, read_only=True)

    class Meta(SubjectSerializer.Meta):
        fields = SubjectSerializer.Meta.fields + ["chapters"]
