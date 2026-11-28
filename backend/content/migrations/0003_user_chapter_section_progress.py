from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ("curriculum", "0002_subject_types_and_board_name"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("content", "0002_user_subject_progress"),
    ]

    operations = [
        migrations.CreateModel(
            name="UserChapterSectionProgress",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                (
                    "section",
                    models.CharField(
                        choices=[
                            ("information", "Information"),
                            ("sources", "Sources and Books"),
                            ("questionnaire", "AI Questionnaire"),
                            ("important", "Important Questions"),
                        ],
                        max_length=20,
                    ),
                ),
                ("is_marked_done", models.BooleanField(default=False)),
                ("marked_at", models.DateTimeField(blank=True, null=True)),
                ("last_updated", models.DateTimeField(auto_now=True)),
                (
                    "chapter",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="section_progress",
                        to="curriculum.chapter",
                    ),
                ),
                (
                    "user",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="chapter_section_progress",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "verbose_name": "User Chapter Section Progress",
                "db_table": "user_chapter_section_progress",
                "unique_together": {("user", "chapter", "section")},
            },
        ),
    ]