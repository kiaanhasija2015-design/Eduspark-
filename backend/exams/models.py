"""
Models for Exam Preparation, Mock Tests, Exam Attempts, and Sample Papers.
"""

from django.db import models
from django.conf import settings
from django.utils import timezone


class MockTest(models.Model):
    """Full-length or chapter-wise mock examination."""

    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, default="")
    class_level = models.ForeignKey(
        "curriculum.ClassLevel", on_delete=models.CASCADE, related_name="mock_tests"
    )
    board = models.ForeignKey(
        "curriculum.Board", on_delete=models.CASCADE, related_name="mock_tests"
    )
    subject = models.ForeignKey(
        "curriculum.Subject",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="mock_tests",
    )
    duration_minutes = models.PositiveIntegerField(default=60)
    total_marks = models.PositiveIntegerField(default=100)
    passing_marks = models.PositiveIntegerField(default=35)
    questions = models.ManyToManyField("quiz.Question", related_name="mock_tests", blank=True)
    instructions = models.TextField(
        blank=True,
        default="1. Answer all questions within the given time limit.\n"
        "2. Each question carries equal marks unless specified.\n"
        "3. Review your answers before submitting.",
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "mock_tests"
        ordering = ["-created_at"]
        verbose_name = "Mock Test"

    def __str__(self):
        return f"{self.title} ({self.board.name} - {self.class_level.name})"


class ExamAttempt(models.Model):
    """Student's attempt at a mock exam."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="exam_attempts"
    )
    mock_test = models.ForeignKey(
        MockTest, on_delete=models.CASCADE, related_name="attempts"
    )
    total_questions = models.PositiveSmallIntegerField(default=0)
    correct_answers = models.PositiveSmallIntegerField(default=0)
    wrong_answers = models.PositiveSmallIntegerField(default=0)
    skipped_answers = models.PositiveSmallIntegerField(default=0)
    marks_obtained = models.FloatField(default=0.0)
    score_percentage = models.FloatField(default=0.0)
    is_passed = models.BooleanField(default=False)
    time_taken_seconds = models.PositiveIntegerField(default=0)
    answers_data = models.JSONField(default=dict, blank=True)  # {question_id: user_answer}
    started_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    is_completed = models.BooleanField(default=False)

    class Meta:
        db_table = "exam_attempts"
        ordering = ["-started_at"]
        verbose_name = "Exam Attempt"

    def __str__(self):
        return f"{self.user.full_name} - {self.mock_test.title} ({self.score_percentage}%)"

    def finalize(self):
        """Calculate percentage, check pass/fail, award XP."""
        if self.mock_test.total_marks > 0:
            self.score_percentage = round(
                (self.marks_obtained / self.mock_test.total_marks) * 100, 1
            )
        self.is_passed = self.marks_obtained >= self.mock_test.passing_marks
        self.is_completed = True
        self.completed_at = timezone.now()
        self.save()

        # Award XP for exam completion
        xp = int(self.marks_obtained * 2)
        if self.is_passed:
            xp += 100
        if self.score_percentage >= 90:
            xp += 200

        if hasattr(self.user, "profile"):
            from rewards.xp_utils import award_xp

            award_xp(self.user, xp, "achievement", self.mock_test.title)
            self.user.profile.total_questions_solved += self.total_questions
            self.user.profile.update_streak()
            self.user.profile.save(update_fields=["total_questions_solved"])


class SamplePaper(models.Model):
    """Board sample papers, PYQs, and solutions."""

    PAPER_TYPES = [
        ("sample", "Sample Question Paper"),
        ("pyq", "Previous Year Question Paper"),
        ("solution", "Marking Scheme & Solution"),
    ]

    title = models.CharField(max_length=200)
    class_level = models.ForeignKey(
        "curriculum.ClassLevel", on_delete=models.CASCADE, related_name="sample_papers"
    )
    board = models.ForeignKey(
        "curriculum.Board", on_delete=models.CASCADE, related_name="sample_papers"
    )
    subject = models.ForeignKey(
        "curriculum.Subject", on_delete=models.CASCADE, related_name="sample_papers"
    )
    year = models.PositiveSmallIntegerField(default=2024)
    paper_type = models.CharField(max_length=20, choices=PAPER_TYPES, default="sample")
    pdf_url = models.URLField(blank=True, default="")
    solution_url = models.URLField(blank=True, default="")
    file_size = models.CharField(max_length=50, blank=True, default="2.4 MB")
    description = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "sample_papers"
        ordering = ["-year", "title"]
        verbose_name = "Sample Paper"

    def __str__(self):
        return f"{self.title} ({self.year} - {self.board.name})"
