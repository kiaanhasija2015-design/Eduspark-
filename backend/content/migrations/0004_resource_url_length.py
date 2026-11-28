from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("content", "0003_user_chapter_section_progress"),
    ]

    operations = [
        migrations.AlterField(
            model_name="resource",
            name="url",
            field=models.URLField(blank=True, default="", max_length=500),
        ),
        migrations.AlterField(
            model_name="contentblock",
            name="image_url",
            field=models.URLField(blank=True, default="", max_length=500),
        ),
    ]