"""Populate classes, boards, class-board links, subjects, and placeholder chapters."""

from curriculum.catalog import BOARDS_BY_CLASS, SubjectTemplate, filter_for_stream, templates_for_class
from content.chapter_llama import generate_subject_chapter_titles
from curriculum.chapter_outlines import chapter_titles_for
from curriculum.models import Board, Chapter, ClassBoard, ClassLevel, Subject


CLASS_PALETTE = [
    ("#EF4444", "rgba(239,68,68,0.08)", "🌱"),
    ("#F59E0B", "rgba(245,158,11,0.08)", "🌿"),
    ("#22C55E", "rgba(34,197,94,0.08)", "🌳"),
    ("#06B6D4", "rgba(6,182,212,0.08)", "🚀"),
    ("#3B82F6", "rgba(59,130,246,0.08)", "⭐"),
    ("#4F46E5", "rgba(79,70,229,0.08)", "🔭"),
    ("#7C3AED", "rgba(124,58,237,0.08)", "🧪"),
    ("#8B5CF6", "rgba(139,92,246,0.08)", "🧲"),
    ("#DB2777", "rgba(219,39,119,0.08)", "🏆"),
    ("#DC2626", "rgba(220,38,38,0.08)", "🎓"),
    ("#6366F1", "rgba(99,102,241,0.08)", "📘"),
    ("#0EA5E9", "rgba(14,165,233,0.08)", "🎯"),
]

BOARDS_DATA = [
    ("CBSE", "Central Board of Secondary Education", "National standard curriculum with NCERT alignment", "🇮🇳", "#3B82F6", "linear-gradient(135deg, #3B82F6, #1D4ED8)", "12.5M"),
    ("ICSE", "Indian Certificate of Secondary Education", "Comprehensive, application-focused curriculum", "🏛️", "#8B5CF6", "linear-gradient(135deg, #8B5CF6, #6D28D9)", "2.8M"),
    ("IGCSE", "International General Certificate of Secondary Education", "Cambridge global curriculum framework", "🌐", "#10B981", "linear-gradient(135deg, #10B981, #047857)", "850K"),
    ("CISCE", "Council for the Indian School Certificate Examinations", "In-depth council certification", "📜", "#F59E0B", "linear-gradient(135deg, #F59E0B, #D97706)", "3.1M"),
    ("IB", "International Baccalaureate", "Inquiry-based international diploma program", "🌟", "#EC4899", "linear-gradient(135deg, #EC4899, #BE185D)", "450K"),
    ("STATE", "State Board", "Regional state education boards", "🏫", "#64748B", "linear-gradient(135deg, #64748B, #475569)", "8.0M"),
]


def populate_curriculum(stdout=None, placeholder_chapters: int = 10) -> dict:
    """Returns handles used by seed_data (class_levels, boards)."""

    def log(msg: str) -> None:
        if stdout:
            stdout.write(msg)

    class_levels: dict[int, ClassLevel] = {}
    for num in range(1, 13):
        color, bg_color, emoji = CLASS_PALETTE[num - 1]
        cl, _ = ClassLevel.objects.update_or_create(
            number=num,
            defaults={
                "name": f"Class {num}",
                "emoji": emoji,
                "color": color,
                "bg_color": bg_color,
                "is_active": True,
            },
        )
        class_levels[num] = cl
    log(f"[OK] Upserted {len(class_levels)} class levels (1–12)\n")

    boards: dict[str, Board] = {}
    for code, full_name, desc, emoji, col, grad, count in BOARDS_DATA:
        b, _ = Board.objects.update_or_create(
            name=code,
            defaults={
                "full_name": full_name,
                "description": desc,
                "emoji": emoji,
                "color": col,
                "gradient": grad,
                "student_count": count,
                "is_active": True,
            },
        )
        boards[code] = b
    log(f"[OK] Upserted {len(boards)} boards\n")

    cb_count = 0
    subject_count = 0
    chapter_count = 0

    for class_num in range(1, 13):
        cl = class_levels[class_num]
        templates = templates_for_class(class_num)
        for board_code in BOARDS_BY_CLASS[class_num]:
            board = boards[board_code]
            cb, _ = ClassBoard.objects.update_or_create(
                class_level=cl,
                board=board,
                defaults={"is_active": True},
            )
            cb_count += 1

            for idx, tpl in enumerate(templates):
                subj, _ = Subject.objects.update_or_create(
                    class_board=cb,
                    name=tpl.name,
                    defaults={
                        "subject_type": tpl.subject_type,
                        "icon": tpl.icon,
                        "color": tpl.color,
                        "gradient": tpl.gradient,
                        "description": tpl.description,
                        "total_chapters": tpl.chapter_count,
                        "order": idx,
                        "is_active": True,
                    },
                )
                subject_count += 1

                chapters_to_make = min(placeholder_chapters, tpl.chapter_count)
                # Drop old generic placeholder rows (duplicate chapter_number keys)
                Chapter.objects.filter(
                    subject=subj, title__icontains="Introduction to"
                ).delete()
                kept: set[int] = set()
                for ch in Chapter.objects.filter(subject=subj).order_by("id"):
                    if ch.chapter_number in kept:
                        ch.delete()
                    else:
                        kept.add(ch.chapter_number)

                stream = ", ".join(tpl.streams) if getattr(tpl, "streams", None) else ""
                titles = generate_subject_chapter_titles(
                    subject_name=tpl.name,
                    board_name=board_code,
                    class_num=class_num,
                    count=chapters_to_make,
                    stream_hint=stream,
                )
                if len(titles) < chapters_to_make:
                    fallback = chapter_titles_for(
                        tpl, chapters_to_make, class_number=class_num
                    )
                    titles = (titles + fallback)[0:chapters_to_make]
                for num, title in enumerate(titles, start=1):
                    _, created = Chapter.objects.update_or_create(
                        subject=subj,
                        chapter_number=num,
                        defaults={
                            "title": title,
                            "description": f"Study notes, practice, and quizzes for {title}.",
                            "difficulty": "medium",
                            "estimated_time_minutes": 35,
                            "order": num,
                            "is_active": True,
                        },
                    )
                    if created:
                        chapter_count += 1
                Chapter.objects.filter(
                    subject=subj, chapter_number__gt=chapters_to_make
                ).delete()

    log(f"[OK] Upserted {cb_count} class-board rows\n")
    log(f"[OK] Upserted {subject_count} subject rows (all classes × boards)\n")
    log(f"[OK] Created {chapter_count} new placeholder chapters\n")

    return {"class_levels": class_levels, "boards": boards}


def subjects_for_student(class_number: int, board_code: str, stream: str = "") -> list[SubjectTemplate]:
    templates = templates_for_class(class_number)
    if class_number >= 11:
        templates = filter_for_stream(templates, stream or "Science")
    return templates