"""Helpers to compute and persist per-subject study progress."""

from __future__ import annotations

from django.utils import timezone

from curriculum.models import Chapter, Subject

from .models import UserChapterSectionProgress, UserProgress, UserSubjectProgress

TRACKED_SECTIONS = UserChapterSectionProgress.TRACKED_FOR_CHAPTER_PERCENT


def recompute_chapter_progress(user, chapter: Chapter) -> UserProgress:
    """Sync chapter row from section marks (Information and AI Questionnaire)."""
    done = 0
    for section in TRACKED_SECTIONS:
        row = UserChapterSectionProgress.objects.filter(
            user=user, chapter=chapter, section=section, is_marked_done=True
        ).first()
        if row:
            done += 1
    pct = int(round((done / len(TRACKED_SECTIONS)) * 100))
    record, _ = UserProgress.objects.get_or_create(user=user, chapter=chapter)
    record.progress_percentage = pct
    record.is_completed = done == len(TRACKED_SECTIONS)
    if record.is_completed and not record.completed_at:
        record.completed_at = timezone.now()
        if hasattr(user, "profile"):
            from rewards.xp_utils import award_xp

            award_xp(user, 25, "chapter", chapter.title)
            user.profile.total_chapters_completed += 1
            user.profile.save(update_fields=["total_chapters_completed"])
    if not record.is_completed:
        record.completed_at = None
    record.save()
    if chapter.subject_id:
        refresh_subject_progress(user, chapter.subject)
    return record


def set_section_marked_done(user, chapter: Chapter, section: str, done: bool) -> UserChapterSectionProgress:
    if section not in dict(UserChapterSectionProgress.SECTION_CHOICES):
        raise ValueError("Invalid section")
    row, _ = UserChapterSectionProgress.objects.get_or_create(
        user=user, chapter=chapter, section=section
    )
    row.is_marked_done = done
    row.marked_at = timezone.now() if done else None
    row.save()
    recompute_chapter_progress(user, chapter)
    return row


def section_progress_map(user, chapter_ids) -> dict:
    rows = UserChapterSectionProgress.objects.filter(
        user=user, chapter_id__in=chapter_ids, is_marked_done=True
    )
    out: dict[int, dict[str, bool]] = {}
    for row in rows:
        out.setdefault(row.chapter_id, {})[row.section] = True
    return out


def compute_chapter_progress_percentage(user, subject: Subject) -> int:
    """
  Subject % = completed section marks / (chapters × tracked tabs).
  Untouched chapters count as 0 so one tab done on one of many chapters stays low.
  """
    chapters = subject.chapters.filter(is_active=True)
    chapter_count = chapters.count()
    if chapter_count == 0:
        return 0

    chapter_ids = list(chapters.values_list("id", flat=True))
    done_sections = UserChapterSectionProgress.objects.filter(
        user=user,
        chapter_id__in=chapter_ids,
        section__in=TRACKED_SECTIONS,
        is_marked_done=True,
    ).count()
    total_slots = chapter_count * len(TRACKED_SECTIONS)
    if total_slots == 0:
        return 0
    return min(100, int(round((done_sections / total_slots) * 100)))


def refresh_subject_progress(user, subject: Subject) -> UserSubjectProgress:
    record, _ = UserSubjectProgress.objects.get_or_create(user=user, subject=subject)
    if record.is_marked_done:
        record.progress_percentage = 100
    else:
        record.progress_percentage = compute_chapter_progress_percentage(user, subject)
    record.save(update_fields=["progress_percentage", "last_updated"])
    return record


def subject_progress_payload(user, subject: Subject) -> dict:
    record = refresh_subject_progress(user, subject)
    completed = UserProgress.objects.filter(
        user=user, chapter__subject=subject, is_completed=True
    ).count()
    return {
        "progress_percentage": record.progress_percentage,
        "is_marked_done": record.is_marked_done,
        "marked_at": record.marked_at.isoformat() if record.marked_at else None,
        "chapters_completed": completed,
    }


def set_subject_marked_done(user, subject: Subject, done: bool) -> UserSubjectProgress:
    record, _ = UserSubjectProgress.objects.get_or_create(user=user, subject=subject)
    record.is_marked_done = done
    if done:
        record.progress_percentage = 100
        record.marked_at = timezone.now()
    else:
        record.marked_at = None
        record.progress_percentage = compute_chapter_progress_percentage(user, subject)
    record.save()
    return record