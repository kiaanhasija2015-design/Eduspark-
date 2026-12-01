"""
User and StudentProfile models for EduSpark.
Custom User model with email-based authentication.
"""

from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models
from django.utils import timezone


class UserManager(BaseUserManager):
    """Custom user manager using email as the unique identifier."""

    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("Email is required")
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("role", "admin")
        return self.create_user(email, password, **extra_fields)


class User(AbstractUser):
    """Custom user model - email based authentication."""

    ROLE_CHOICES = [
        ("student", "Student"),
        ("parent", "Parent"),
        ("teacher", "Teacher"),
        ("admin", "Admin"),
    ]

    username = None  # Remove username field
    email = models.EmailField(unique=True)
    full_name = models.CharField(max_length=150)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default="student")
    avatar_url = models.URLField(blank=True, default="")
    google_id = models.CharField(max_length=100, blank=True, default="")
    is_email_verified = models.BooleanField(default=False)
    date_joined = models.DateTimeField(default=timezone.now)

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["full_name"]

    class Meta:
        db_table = "users"
        verbose_name = "User"
        verbose_name_plural = "Users"

    def __str__(self):
        return f"{self.full_name} ({self.email})"


class StudentProfile(models.Model):
    """Extended profile for student users with academic and gamification data."""

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile")

    bio = models.TextField(blank=True, default="")
    class_number = models.PositiveSmallIntegerField(null=True, blank=True)
    class_roman = models.CharField(max_length=5, blank=True, default="")
    board_code = models.CharField(max_length=20, blank=True, default="")
    stream = models.CharField(max_length=30, blank=True, default="")
    favourite_subject = models.CharField(max_length=50, blank=True, default="")
    study_subjects = models.JSONField(default=list, blank=True)
    study_goal = models.CharField(max_length=80, blank=True, default="")
    friends_discoverable = models.BooleanField(
        default=False,
        help_text="True after a completed student sign-up; allows tag search and friend adds.",
    )

    # Academic info
    class_level = models.ForeignKey(
        "curriculum.ClassLevel",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="students",
    )
    board = models.ForeignKey(
        "curriculum.Board",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="students",
    )

    # Gamification
    xp_points = models.PositiveIntegerField(default=0)
    coins = models.PositiveIntegerField(default=0)
    level = models.PositiveIntegerField(default=1)
    daily_xp_goal = models.PositiveIntegerField(default=100)
    daily_streak = models.PositiveIntegerField(default=0)
    longest_streak = models.PositiveIntegerField(default=0)
    last_activity_date = models.DateField(null=True, blank=True)

    # Study stats
    total_study_time_minutes = models.PositiveIntegerField(default=0)
    total_questions_solved = models.PositiveIntegerField(default=0)
    total_chapters_completed = models.PositiveIntegerField(default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "student_profiles"
        verbose_name = "Student Profile"

    def __str__(self):
        return f"{self.user.full_name} - Level {self.level}"

    def add_xp(self, amount):
        """Add XP and handle level-up logic."""
        self.xp_points += amount
        # Level up every 1000 XP
        new_level = (self.xp_points // 1000) + 1
        if new_level > self.level:
            self.level = new_level
            self.coins += 50  # Bonus coins on level up
        self.save(update_fields=["xp_points", "level", "coins"])

    def update_streak(self):
        """Update daily streak based on activity."""
        today = timezone.now().date()
        if self.last_activity_date == today:
            return  # Already active today

        if self.last_activity_date == today - timezone.timedelta(days=1):
            self.daily_streak += 1
        else:
            self.daily_streak = 1

        if self.daily_streak > self.longest_streak:
            self.longest_streak = self.daily_streak

        self.last_activity_date = today
        self.save(
            update_fields=[
                "daily_streak",
                "longest_streak",
                "last_activity_date",
            ]
        )


class SignupEmailOTP(models.Model):
    """One-time codes for verifying email addresses during signup."""

    email = models.EmailField(db_index=True)
    otp_hash = models.CharField(max_length=128)
    otp_expires_at = models.DateTimeField()
    verification_token = models.CharField(max_length=64, blank=True, default="")
    token_expires_at = models.DateTimeField(null=True, blank=True)
    consumed_at = models.DateTimeField(null=True, blank=True)
    attempts = models.PositiveSmallIntegerField(default=0)
    last_sent_at = models.DateTimeField(default=timezone.now)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "signup_email_otps"
        ordering = ["-created_at"]

    def __str__(self):
        return f"Signup OTP for {self.email}"


class Friendship(models.Model):
    """Classmate connection, stored in both directions so each side sees the other."""

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="friendships")
    friend = models.ForeignKey(User, on_delete=models.CASCADE, related_name="friend_of")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "friendships"
        constraints = [
            models.UniqueConstraint(fields=["user", "friend"], name="unique_user_friend"),
        ]
        ordering = ["friend__full_name"]
        verbose_name = "Friendship"

    def __str__(self):
        return f"{self.user.full_name} → {self.friend.full_name}"


class IssuedToken(models.Model):
    """JWT sessions that must exist in the database to be accepted."""

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="issued_tokens")
    jti = models.CharField(max_length=255, unique=True)
    token = models.TextField(unique=True)
    expires_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)
    revoked_at = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "issued_tokens"
        ordering = ["-created_at"]
        verbose_name = "Issued token"

    def __str__(self):
        state = "active" if self.is_active else "revoked"
        return f"{self.user.email} ({state})"
