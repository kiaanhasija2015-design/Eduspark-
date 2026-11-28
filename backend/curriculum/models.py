"""
Models for the curriculum hierarchy:
ClassLevel → Board → ClassBoard (M2M) → Subject → Chapter
"""

from django.db import models


class ClassLevel(models.Model):
    """Represents a class/grade level (1-12)."""

    number = models.PositiveSmallIntegerField(unique=True)
    name = models.CharField(max_length=20)  # e.g., "Class 1"
    emoji = models.CharField(max_length=10, default="📖")
    color = models.CharField(max_length=20, default="#4F46E5")
    bg_color = models.CharField(max_length=30, default="rgba(79,70,229,0.08)")
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "class_levels"
        ordering = ["number"]
        verbose_name = "Class Level"

    def __str__(self):
        return self.name


class Board(models.Model):
    """Education boards (CBSE, ICSE, IGCSE, IB, CISCE)."""

    BOARD_CHOICES = [
        ("CBSE", "Central Board of Secondary Education"),
        ("ICSE", "Indian Certificate of Secondary Education"),
        ("IGCSE", "International General Certificate of Secondary Education"),
        ("IB", "International Baccalaureate"),
        ("CISCE", "Council for the Indian School Certificate Examinations"),
    ]

    name = models.CharField(max_length=20, unique=True)
    full_name = models.CharField(max_length=100)
    description = models.TextField(blank=True, default="")
    emoji = models.CharField(max_length=10, default="🎓")
    color = models.CharField(max_length=20, default="#4F46E5")
    gradient = models.CharField(max_length=100, default="linear-gradient(135deg, #4F46E5, #6366F1)")
    student_count = models.CharField(max_length=20, default="0")
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "boards"
        verbose_name = "Board"

    def __str__(self):
        return self.name


class ClassBoard(models.Model):
    """Many-to-many relationship between classes and boards."""

    class_level = models.ForeignKey(
        ClassLevel, on_delete=models.CASCADE, related_name="class_boards"
    )
    board = models.ForeignKey(
        Board, on_delete=models.CASCADE, related_name="class_boards"
    )
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "class_boards"
        unique_together = ("class_level", "board")
        verbose_name = "Class-Board Mapping"

    def __str__(self):
        return f"{self.class_level.name} - {self.board.name}"


class Subject(models.Model):
    """Subjects available for each class-board combination."""

    SUBJECT_TYPES = [
        ("science", "Science"),
        ("maths", "Mathematics"),
        ("hindi", "Hindi"),
        ("english", "English"),
        ("history", "History"),
        ("geography", "Geography"),
        ("spanish", "Spanish"),
        ("french", "French"),
        ("sanskrit", "Sanskrit"),
        ("german", "German"),
        ("evs", "Environmental Studies"),
        ("social_science", "Social Science"),
        ("physics", "Physics"),
        ("chemistry", "Chemistry"),
        ("biology", "Biology"),
        ("computer_science", "Computer Science"),
        ("economics", "Economics"),
        ("accountancy", "Accountancy"),
        ("business_studies", "Business Studies"),
        ("political_science", "Political Science"),
        ("psychology", "Psychology"),
        ("sociology", "Sociology"),
        ("physical_education", "Physical Education"),
    ]

    name = models.CharField(max_length=50)
    subject_type = models.CharField(max_length=20, choices=SUBJECT_TYPES)
    icon = models.CharField(max_length=10, default="📚")
    color = models.CharField(max_length=20, default="#4F46E5")
    gradient = models.CharField(max_length=100, default="linear-gradient(135deg, #4F46E5, #6366F1)")
    class_board = models.ForeignKey(
        ClassBoard, on_delete=models.CASCADE, related_name="subjects"
    )
    description = models.TextField(blank=True, default="")
    total_chapters = models.PositiveSmallIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        db_table = "subjects"
        ordering = ["order", "name"]
        verbose_name = "Subject"

    def __str__(self):
        return f"{self.name} ({self.class_board})"


class SubjectSubsection(models.Model):
    """Subsections within a subject (e.g., Physics/Chemistry/Biology under Science)."""

    subject = models.ForeignKey(
        Subject, on_delete=models.CASCADE, related_name="subsections"
    )
    name = models.CharField(max_length=50)  # e.g., "Physics", "Hindi Vyakaran"
    icon = models.CharField(max_length=10, default="📖")
    description = models.TextField(blank=True, default="")
    order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        db_table = "subject_subsections"
        ordering = ["order"]
        verbose_name = "Subject Subsection"

    def __str__(self):
        return f"{self.subject.name} → {self.name}"


class Chapter(models.Model):
    """Chapters within a subject or subsection."""

    DIFFICULTY_CHOICES = [
        ("easy", "Easy"),
        ("medium", "Medium"),
        ("hard", "Hard"),
    ]

    subject = models.ForeignKey(
        Subject, on_delete=models.CASCADE, related_name="chapters"
    )
    subsection = models.ForeignKey(
        SubjectSubsection,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="chapters",
    )
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, default="")
    chapter_number = models.PositiveSmallIntegerField(default=1)
    difficulty = models.CharField(
        max_length=10, choices=DIFFICULTY_CHOICES, default="medium"
    )
    estimated_time_minutes = models.PositiveSmallIntegerField(default=30)
    is_active = models.BooleanField(default=True)
    order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        db_table = "chapters"
        ordering = ["order", "chapter_number"]
        verbose_name = "Chapter"

    def __str__(self):
        return f"Ch.{self.chapter_number}: {self.title}"
