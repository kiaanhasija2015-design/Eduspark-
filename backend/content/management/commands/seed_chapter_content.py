"""Fill chapter study content via local Llama (≥5 blocks/resources/questions per chapter)."""

from django.core.management.base import BaseCommand
from content.chapter_llama import MIN_PER_TAB
from content.chapter_seed import chapter_needs_seed, seed_chapter_content
from curriculum.models import Chapter


class Command(BaseCommand):
    help = (
        f"Generate at least {MIN_PER_TAB} content blocks, resources, and practice questions "
        "per chapter using the local Llama model (Ollama)."
    )

    def add_arguments(self, parser):
        parser.add_argument("--class-level", type=int, default=None, help="Only this class number (1–12)")
        parser.add_argument("--subject", type=str, default=None, help="Filter by subject name")
        parser.add_argument("--chapter-id", type=int, default=None, help="Seed a single chapter")
        parser.add_argument("--min", type=int, default=MIN_PER_TAB, dest="minimum")
        parser.add_argument("--force", action="store_true", help="Replace existing seeded content")
        parser.add_argument(
            "--no-internet",
            action="store_true",
            help="Deprecated (ignored). Kept for backwards-compatible CLI flags.",
        )
        parser.add_argument("--limit", type=int, default=0, help="Max chapters to process (0 = all)")

    def handle(self, *args, **options):
        qs = Chapter.objects.filter(is_active=True).select_related(
            "subject",
            "subject__class_board",
            "subject__class_board__class_level",
            "subject__class_board__board",
        )

        if options["chapter_id"]:
            qs = qs.filter(pk=options["chapter_id"])
        if options["class_level"]:
            qs = qs.filter(subject__class_board__class_level__number=options["class_level"])
        if options["subject"]:
            qs = qs.filter(subject__name__iexact=options["subject"].strip())

        limit = options["limit"]
        if limit > 0:
            qs = qs[:limit]

        total = qs.count()
        done = 0
        skipped = 0
        self.stdout.write(f"Processing {total} chapter(s)...")

        for chapter in qs.iterator():
            if not options["force"] and not chapter_needs_seed(chapter, options["minimum"]):
                skipped += 1
                continue
            try:
                result = seed_chapter_content(
                    chapter,
                    force=options["force"],
                    minimum=options["minimum"],
                    use_internet=not options["no_internet"],
                )
                if result.get("skipped"):
                    skipped += 1
                else:
                    done += 1
                    self.stdout.write(
                        f"  Ch.{chapter.chapter_number} {chapter.title} "
                        f"({chapter.subject.name}): "
                        f"+{result['blocks']} blocks, +{result['resources']} resources, +{result['questions']} Q"
                    )
            except Exception as exc:
                self.stderr.write(self.style.ERROR(f"Failed chapter {chapter.id}: {exc}"))

        self.stdout.write(self.style.SUCCESS(f"Done. Seeded {done}, skipped {skipped}."))