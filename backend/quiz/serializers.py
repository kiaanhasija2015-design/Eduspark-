"""Serializers for quiz engine."""

from rest_framework import serializers
from .models import Question, QuizAttempt, QuizAnswer, DailyChallenge


class QuestionSerializer(serializers.ModelSerializer):
    subject_name = serializers.SerializerMethodField()
    chapter_title = serializers.SerializerMethodField()

    class Meta:
        model = Question
        fields = [
            "id", "question_type", "difficulty", "text", "options",
            "correct_answer", "explanation", "subject_name", "chapter_title", "xp_reward",
        ]

    def get_subject_name(self, obj):
        if not getattr(obj, "subject_id", None):
            return None
        return obj.subject.name

    def get_chapter_title(self, obj):
        if not getattr(obj, "chapter_id", None):
            return None
        return obj.chapter.title


class QuestionWithAnswerSerializer(QuestionSerializer):
    """Includes correct answer. Kept for quiz result responses."""

    class Meta(QuestionSerializer.Meta):
        fields = QuestionSerializer.Meta.fields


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
    grade = serializers.IntegerField(min_value=1, max_value=12)
    board = serializers.CharField(max_length=20)
    topic = serializers.CharField(max_length=200)
    subject = serializers.CharField(max_length=100, required=False, allow_blank=True)
    chapter_id = serializers.IntegerField(required=False, allow_null=True)
    force_ai = serializers.BooleanField(required=False, default=False)
    question_type = serializers.CharField(max_length=20, required=False, default="mcq")
    num_questions = serializers.IntegerField(min_value=1, max_value=20, default=5)
    difficulty = serializers.CharField(max_length=10, required=False, default="medium")


class DailyChallengeGenerateSerializer(serializers.Serializer):
    subject = serializers.CharField(max_length=100)
    difficulty = serializers.ChoiceField(choices=["easy", "medium", "hard"])
    use_ai = serializers.BooleanField(required=False, default=False)


class DailyChallengeAnswerSerializer(serializers.Serializer):
    question_id = serializers.IntegerField()
    user_answer = serializers.CharField(allow_blank=True, max_length=500)


class DailyChallengeCompleteSerializer(serializers.Serializer):
    answers = DailyChallengeAnswerSerializer(many=True)
    time_taken_seconds = serializers.IntegerField(required=False, default=0, min_value=0)
