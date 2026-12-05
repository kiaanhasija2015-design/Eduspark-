"""Populate classes I–XII, boards, and class-appropriate subjects in the database."""

from django.core.management.base import BaseCommand

from curriculum.population import populate_curriculum


class Command(BaseCommand):
    help = "Seed full curriculum (classes 1–12, boards, subjects, placeholder chapters)"

    def add_arguments(self, parser):
        parser.add_argument(
            "--chapters",
            type=int,
            default=10,
            help="Placeholder chapters per subject (default: 10)",
        )

    def handle(self, *args, **options):
        self.stdout.write("Seeding curriculum catalog...")
        populate_curriculum(
            stdout=self.stdout,
            placeholder_chapters=max(1, options["chapters"]),
        )
        self.stdout.write(
            self.style.SUCCESS(
                "Curriculum seed complete. Chapter titles are generated with Llama where possible."
            )
        )