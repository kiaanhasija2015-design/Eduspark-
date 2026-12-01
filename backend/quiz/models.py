"""
Models for question bank, quiz attempts, and daily challenges.
Supports MCQ, Fill in blanks, Assertion-Reason, HOTS, and Numerical question types.
"""

from django.db import models
from django.conf import settings


class Question(models.Model):
    """Question bank entry supporting multiple question types."""

    QUESTION_TYPES = [
        ("mcq", "Multiple Choice"),
        ("fill_blank", "Fill in the Blanks"),
        ("assertion_reason", "Assertion-Reason"),
        ("hots", "Higher Order Thinking"),
        ("numerical", "Numerical"),
        ("true_false", "True/False"),
    ]

    DIFFICULTY_CHOICES = [
        ("easy", "Easy"),
        ("medium", "Medium"),
        ("hard", "Hard"),
    ]

    subject = models.ForeignKey(
        "curriculum.Subject", on_delete=models.CASCADE, related_name="questions"
    )
    chapter = models.ForeignKey(
        "curriculum.Chapter",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="questions",
    )
    question_type = models.CharField(max_length=20, choices=QUESTION_TYPES, default="mcq")
    difficulty = models.CharField(max_length=10, choices=DIFFICULTY_CHOICES, default="medium")
    text = models.TextField()
    # For MCQ: JSON array of option strings
    options = models.JSONField(default=list, blank=True)
    # For MCQ: index of correct option; for fill_blank: the answer string; for numerical: the number
    correct_answer = models.CharField(max_length=500)
    explanation = models.TextField(blank=True, default="")
    is_important = models.BooleanField(default=False)
    is_ai_generated = models.BooleanField(default=False)
    xp_reward = models.PositiveSmallIntegerField(default=10)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "questions"
        verbose_name = "Question"

    def __str__(self):
        return f"[{self.question_type}] {self.text[:80]}..."


class QuizAttempt(models.Model):
    """A user's quiz/test attempt."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="quiz_attempts"
    )
    title = models.CharField(max_length=200, default="Quiz")
    quiz_type = models.CharField(
        max_length=30,
        choices=[
            ("practice", "Practice"),
            ("daily_challenge", "Daily Challenge"),
            ("mock_test", "Mock Test"),
            ("timed", "Timed Quiz"),
        ],
        default="practice",
    )
    total_questions = models.PositiveSmallIntegerField(default=0)
    correct_answers = models.PositiveSmallIntegerField(default=0)
    wrong_answers = models.PositiveSmallIntegerField(default=0)
    skipped = models.PositiveSmallIntegerField(default=0)
    score_percentage = models.FloatField(default=0.0)
    xp_earned = models.PositiveIntegerField(default=0)
    time_taken_seconds = models.PositiveIntegerField(default=0)
    started_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    is_completed = models.BooleanField(default=False)

    class Meta:
        db_table = "quiz_attempts"
        ordering = ["-started_at"]
        verbose_name = "Quiz Attempt"

    def __str__(self):
        return f"{self.user.full_name} - {self.title}: {self.score_percentage}%"

    def finalize(self):
        """Calculate final score and award XP."""
        if self.total_questions > 0:
            self.score_percentage = round(
                (self.correct_answers / self.total_questions) * 100, 1
            )
        self.is_completed = True
        from django.utils import timezone
        self.completed_at = timezone.now()

        # Calculate XP
        self.xp_earned = self.correct_answers * 10
        if self.score_percentage >= 80:
            self.xp_earned += 50  # Bonus for great performance
        if self.score_percentage == 100:
            self.xp_earned += 100  # Perfect score bonus

        self.save()

        # Award XP to user
        if hasattr(self.user, "profile"):
            from rewards.xp_utils import award_xp

            award_xp(self.user, self.xp_earned, "quiz", self.title)
            self.user.profile.total_questions_solved += self.total_questions
            self.user.profile.update_streak()
            self.user.profile.save(update_fields=["total_questions_solved"])


class QuizAnswer(models.Model):
    """Individual answer within a quiz attempt."""

    attempt = models.ForeignKey(
        QuizAttempt, on_delete=models.CASCADE, related_name="answers"
    )
    question = models.ForeignKey(
        Question, on_delete=models.CASCADE, related_name="answers"
    )
    user_answer = models.CharField(max_length=500, blank=True, default="")
    is_correct = models.BooleanField(default=False)
    time_taken_seconds = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = "quiz_answers"
        verbose_name = "Quiz Answer"

    def __str__(self):
        return f"Q{self.question.id}: {'✓' if self.is_correct else '✗'}"


class DailyChallenge(models.Model):
    """Daily challenge configuration."""

    date = models.DateField(unique=True)
    title = models.CharField(max_length=200, default="Daily Challenge")
    description = models.TextField(blank=True, default="")
    questions = models.ManyToManyField(Question, related_name="daily_challenges")
    xp_bonus = models.PositiveIntegerField(default=200)
    time_limit_seconds = models.PositiveIntegerField(default=300)  # 5 minutes
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "daily_challenges"
        ordering = ["-date"]
        verbose_name = "Daily Challenge"

    def __str__(self):
        return f"{self.date}: {self.title}"
