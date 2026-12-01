"""Models for rewards, badges, and XP history."""

from django.db import models
from django.conf import settings


class Badge(models.Model):
    """Achievement badges that students can earn."""

    name = models.CharField(max_length=100)
    icon = models.CharField(max_length=10, default="🏆")
    description = models.TextField()
    criteria = models.TextField(help_text="Criteria to earn this badge")
    xp_required = models.PositiveIntegerField(default=0)
    badge_type = models.CharField(
        max_length=20,
        choices=[
            ("streak", "Streak"),
            ("quiz", "Quiz"),
            ("study", "Study"),
            ("special", "Special"),
        ],
        default="special",
    )
    color = models.CharField(max_length=20, default="#4F46E5")
    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "badges"
        verbose_name = "Badge"

    def __str__(self):
        return f"{self.icon} {self.name}"


class UserBadge(models.Model):
    """Badges earned by users."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="badges"
    )
    badge = models.ForeignKey(Badge, on_delete=models.CASCADE, related_name="earned_by")
    earned_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "user_badges"
        unique_together = ("user", "badge")
        verbose_name = "User Badge"

    def __str__(self):
        return f"{self.user.full_name} earned {self.badge.name}"


class DailyActivity(models.Model):
    """Per-day XP and study time for dashboard goals and charts."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="daily_activity",
    )
    activity_date = models.DateField()
    xp_earned = models.PositiveIntegerField(default=0)
    study_minutes = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = "daily_activity"
        constraints = [
            models.UniqueConstraint(
                fields=["user", "activity_date"],
                name="unique_user_activity_date",
            ),
        ]
        ordering = ["-activity_date"]
        verbose_name = "Daily activity"

    def __str__(self):
        return f"{self.user_id} · {self.activity_date} · {self.xp_earned} XP"


class XPHistory(models.Model):
    """Track XP earning history."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="xp_history"
    )
    amount = models.IntegerField()
    source = models.CharField(
        max_length=30,
        choices=[
            ("quiz", "Quiz"),
            ("chapter", "Chapter Completion"),
            ("daily_challenge", "Daily Challenge"),
            ("streak", "Streak Bonus"),
            ("ai_tutor", "AI Tutor"),
            ("level_up", "Level Up Bonus"),
            ("achievement", "Achievement"),
        ],
    )
    description = models.CharField(max_length=200, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "xp_history"
        ordering = ["-created_at"]
        verbose_name = "XP History"

    def __str__(self):
        return f"{self.user.full_name}: +{self.amount} XP ({self.source})"
