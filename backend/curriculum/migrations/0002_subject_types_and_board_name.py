from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("curriculum", "0001_initial"),
    ]

    operations = [
        migrations.AlterField(
            model_name="board",
            name="name",
            field=models.CharField(max_length=20, unique=True),
        ),
        migrations.AlterField(
            model_name="subject",
            name="subject_type",
            field=models.CharField(
                choices=[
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
                ],
                max_length=20,
            ),
        ),
    ]