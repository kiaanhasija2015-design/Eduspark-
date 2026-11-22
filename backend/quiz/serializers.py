"""Serializers for quiz engine."""

from rest_framework import serializers
from .models import Question, QuizAttempt, QuizAnswer, DailyChallenge


class QuestionSerializer(serializers.ModelSerializer):
    subject_name = serializers.CharField(source="subject.name", read_only=True)
    chapter_title = serializers.CharField(source="chapter.title", read_only=True, default=None)

    class Meta:
        model = Question
        fields = [
            "id", "question_type", "difficulty", "text", "options",
            "explanation", "subject_name", "chapter_title", "xp_reward",
        ]
        # Don't expose correct_answer in list views


class QuestionWithAnswerSerializer(QuestionSerializer):
    """Includes correct answer - only used after submission."""
    class Meta(QuestionSerializer.Meta):
        fields = QuestionSerializer.Meta.fields + ["correct_answer"]


class SubmitAnswerSerializer(serializers.Serializer):
    question_id = serializers.IntegerField()
    user_answer = serializers.CharField(allow_blank=True)
    time_taken_seconds = serializers.IntegerField(default=0)


class QuizAttemptSerializer(serializers.ModelSerializer):
    class Meta:
        model = QuizAttempt
        fields = [
            "id", "title", "quiz_type", "total_questions",
            "correct_answers", "wrong_answers", "skipped",
            "score_percentage", "xp_earned", "time_taken_seconds",
            "started_at", "completed_at", "is_completed",
        ]


class QuizAnswerSerializer(serializers.ModelSerializer):
    question = QuestionWithAnswerSerializer(read_only=True)

    class Meta:
        model = QuizAnswer
        fields = ["id", "question", "user_answer", "is_correct", "time_taken_seconds"]


class QuizResultSerializer(serializers.ModelSerializer):
    answers = QuizAnswerSerializer(many=True, read_only=True)

    class Meta:
        model = QuizAttempt
        fields = [
            "id", "title", "quiz_type", "total_questions",
            "correct_answers", "wrong_answers", "skipped",
            "score_percentage", "xp_earned", "time_taken_seconds",
            "started_at", "completed_at", "answers",
        ]


class DailyChallengeSerializer(serializers.ModelSerializer):
    questions = QuestionSerializer(many=True, read_only=True)
    question_count = serializers.SerializerMethodField()

    class Meta:
        model = DailyChallenge
        fields = ["id", "date", "title", "description", "xp_bonus", "time_limit_seconds", "questions", "question_count"]

    def get_question_count(self, obj):
        return obj.questions.count()


class GenerateQuizSerializer(serializers.Serializer):
    """Input for AI quiz generation."""
    grade = serializers.IntegerField(min_value=1, max_value=10)
    board = serializers.CharField(max_length=10)
    topic = serializers.CharField(max_length=200)
    question_type = serializers.CharField(max_length=20, required=False, default="mcq")
    num_questions = serializers.IntegerField(min_value=1, max_value=20, default=5)
    difficulty = serializers.CharField(max_length=10, required=False, default="medium")
