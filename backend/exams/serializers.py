"""Serializers for Exams, Mock Tests, Attempts, and Sample Papers."""

from rest_framework import serializers
from .models import MockTest, ExamAttempt, SamplePaper
from quiz.models import Question
from quiz.serializers import QuestionSerializer


class ExamQuestionSerializer(serializers.ModelSerializer):
    """Questions served during a live mock (no correct answer)."""

    class Meta:
        model = Question
        fields = [
            "id",
            "question_type",
            "difficulty",
            "text",
            "options",
            "explanation",
            "xp_reward",
        ]


class MockTestListSerializer(serializers.ModelSerializer):
    """List representation of mock tests."""

    class_level_name = serializers.CharField(source="class_level.name", read_only=True)
    board_name = serializers.CharField(source="board.name", read_only=True)
    subject_name = serializers.CharField(source="subject.name", read_only=True, default=None)
    question_count = serializers.SerializerMethodField()

    class Meta:
        model = MockTest
        fields = [
            "id",
            "title",
            "description",
            "class_level",
            "class_level_name",
            "board",
            "board_name",
            "subject",
            "subject_name",
            "duration_minutes",
            "total_marks",
            "passing_marks",
            "question_count",
            "instructions",
            "created_at",
        ]

    def get_question_count(self, obj):
        return obj.questions.count()


class MockTestDetailSerializer(MockTestListSerializer):
    """Detailed view including test questions without answers."""

    questions = ExamQuestionSerializer(many=True, read_only=True)

    class Meta(MockTestListSerializer.Meta):
        fields = MockTestListSerializer.Meta.fields + ["questions"]


class ExamAttemptSerializer(serializers.ModelSerializer):
    """Serializer for exam attempts results."""

    mock_test_title = serializers.CharField(source="mock_test.title", read_only=True)

    class Meta:
        model = ExamAttempt
        fields = [
            "id",
            "mock_test",
            "mock_test_title",
            "total_questions",
            "correct_answers",
            "wrong_answers",
            "skipped_answers",
            "marks_obtained",
            "score_percentage",
            "is_passed",
            "time_taken_seconds",
            "answers_data",
            "started_at",
            "completed_at",
            "is_completed",
        ]
        read_only_fields = [
            "total_questions",
            "correct_answers",
            "wrong_answers",
            "skipped_answers",
            "marks_obtained",
            "score_percentage",
            "is_passed",
            "completed_at",
            "is_completed",
        ]


class GenerateMockTestSerializer(serializers.Serializer):
    subject_id = serializers.IntegerField(min_value=1)


class SubmitExamAttemptSerializer(serializers.Serializer):
    """Serializer for submitting answers for an exam attempt."""

    # answers: dict mapping question_id (as str/int) to selected option/value
    answers = serializers.DictField(
        child=serializers.CharField(allow_blank=True), required=True
    )
    time_taken_seconds = serializers.IntegerField(min_value=0, default=0)


class SamplePaperSerializer(serializers.ModelSerializer):
    """Serializer for sample papers and previous year papers."""

    class_level_name = serializers.CharField(source="class_level.name", read_only=True)
    board_name = serializers.CharField(source="board.name", read_only=True)
    subject_name = serializers.CharField(source="subject.name", read_only=True)

    class Meta:
        model = SamplePaper
        fields = [
            "id",
            "title",
            "class_level",
            "class_level_name",
            "board",
            "board_name",
            "subject",
            "subject_name",
            "year",
            "paper_type",
            "pdf_url",
            "solution_url",
            "file_size",
            "description",
            "created_at",
        ]
