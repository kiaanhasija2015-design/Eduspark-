"""Views for content, resources, notes, and progress."""

from rest_framework import status, generics
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response

from curriculum.models import Chapter, Subject

from .chapter_seed import chapter_needs_seed, seed_chapter_content_fast
from .chapter_content_fallback import content_is_placeholder
from .models import (
    ContentBlock,
    Resource,
    SavedNote,
    UserChapterSectionProgress,
    UserProgress,
    UserSubjectProgress,
)
from .progress_utils import (
    refresh_subject_progress,
    section_progress_map,
    set_section_marked_done,
    set_subject_marked_done,
    subject_progress_payload,
)
from .serializers import (
    ContentBlockSerializer,
    ResourceSerializer,
    SavedNoteSerializer,
    CreateNoteSerializer,
    UserChapterSectionProgressSerializer,
    UserProgressSerializer,
    UserSubjectProgressSerializer,
)


def _try_rename_placeholder_chapter(chapter) -> None:
    """If a chapter still has a generic placeholder title, try Ollama to fix it."""
    import re
    if not re.match(r"^.+ — Unit \d+$", chapter.title):
        return
    try:
        from content.chapter_llama import generate_subject_chapter_titles
        subject = chapter.subject
        cb = subject.class_board
        titles = generate_subject_chapter_titles(
            subject_name=subject.name,
            board_name=cb.board.name,
            class_num=cb.class_level.number,
            count=subject.total_chapters or 10,
        )
        idx = chapter.chapter_number - 1
        if titles and 0 <= idx < len(titles):
            chapter.title = titles[idx]
            chapter.save(update_fields=["title"])
    except Exception:
        pass


def _ensure_chapter_seeded(chapter_id: int) -> None:
    try:
        chapter = Chapter.objects.select_related(
            "subject__class_board__class_level",
            "subject__class_board__board",
        ).get(pk=chapter_id, is_active=True)
    except Chapter.DoesNotExist:
        return
    _try_rename_placeholder_chapter(chapter)
    stale = content_is_placeholder(
        list(ContentBlock.objects.filter(chapter=chapter).order_by("order", "id")[:8])
    )
    if chapter_needs_seed(chapter) or stale:
        try:
            seed_chapter_content_fast(chapter, force=stale)
        except Exception:
            pass


@api_view(["GET"])
@permission_classes([AllowAny])
def chapter_info(request, chapter_id):
    """Get all content blocks (explanations, formulas, etc.) for a chapter."""
    _ensure_chapter_seeded(chapter_id)
    blocks = ContentBlock.objects.filter(chapter_id=chapter_id).order_by("order")
    serializer = ContentBlockSerializer(blocks, many=True)
    return Response(serializer.data)


@api_view(["GET"])
@permission_classes([AllowAny])
def chapter_resources(request, chapter_id):
    """Get all resources (PDFs, worksheets, etc.) for a chapter."""
    _ensure_chapter_seeded(chapter_id)
    resources = Resource.objects.filter(chapter_id=chapter_id).order_by("order")
    serializer = ResourceSerializer(resources, many=True)
    return Response(serializer.data)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def save_note(request):
    """Save a note for the current user."""
    serializer = CreateNoteSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    note = SavedNote.objects.create(
        user=request.user,
        title=data["title"],
        content=data["content"],
        chapter_id=data.get("chapter_id"),
    )
    return Response(
        SavedNoteSerializer(note).data,
        status=status.HTTP_201_CREATED,
    )


class SavedNotesListView(generics.ListAPIView):
    """List all saved notes for the current user."""
    serializer_class = SavedNoteSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        return SavedNote.objects.filter(user=self.request.user)


@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def delete_note(request, note_id):
    """Delete a saved note."""
    try:
        note = SavedNote.objects.get(id=note_id, user=request.user)
        note.delete()
        return Response({"message": "Note deleted."})
    except SavedNote.DoesNotExist:
        return Response(
            {"error": "Note not found."}, status=status.HTTP_404_NOT_FOUND
        )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def update_progress(request):
    """Update user's progress on a chapter."""
    chapter_id = request.data.get("chapter_id")
    try:
        progress = int(request.data.get("progress_percentage", 0) or 0)
    except (TypeError, ValueError):
        progress = 0
    try:
        time_spent = int(request.data.get("time_spent_minutes", 0) or 0)
    except (TypeError, ValueError):
        time_spent = 0

    if not chapter_id:
        return Response(
            {"error": "chapter_id is required"},
            status=status.HTTP_400_BAD_REQUEST,
        )

    user_progress, created = UserProgress.objects.get_or_create(
        user=request.user,
        chapter_id=chapter_id,
    )
    user_progress.progress_percentage = min(progress, 100)
    user_progress.time_spent_minutes += time_spent

    if progress >= 100 and not user_progress.is_completed:
        user_progress.is_completed = True
        from django.utils import timezone
        user_progress.completed_at = timezone.now()
        # Award XP for completion
        if hasattr(request.user, "profile"):
            from rewards.xp_utils import award_xp, record_study_minutes

            award_xp(request.user, 50, "chapter", "Chapter completed")
            request.user.profile.total_chapters_completed += 1
            request.user.profile.save(update_fields=["total_chapters_completed"])

    if time_spent > 0:
        from rewards.xp_utils import record_study_minutes

        record_study_minutes(request.user, time_spent)

    user_progress.save()

    if user_progress.chapter and user_progress.chapter.subject_id:
        refresh_subject_progress(request.user, user_progress.chapter.subject)

    return Response(UserProgressSerializer(user_progress).data)


VALID_SECTIONS = {"information", "sources", "questionnaire", "important"}


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def chapter_section_progress(request, chapter_id):
    """GET section marks for a chapter; POST to mark a tab done/undone."""
    try:
        chapter = Chapter.objects.select_related("subject").get(pk=chapter_id, is_active=True)
    except Chapter.DoesNotExist:
        return Response({"error": "Chapter not found."}, status=status.HTTP_404_NOT_FOUND)

    if request.method == "GET":
        rows = chapter.section_progress.filter(user=request.user)
        return Response(UserChapterSectionProgressSerializer(rows, many=True).data)

    section = (request.data.get("section") or "").strip().lower()
    if section not in VALID_SECTIONS:
        return Response({"error": "Invalid section."}, status=status.HTTP_400_BAD_REQUEST)

    done = request.data.get("is_marked_done")
    if done is None:
        done = request.data.get("done")
    if isinstance(done, str):
        done = done.lower() in ("1", "true", "yes", "done")
    else:
        done = bool(done)

    row = set_section_marked_done(request.user, chapter, section, done)
    chapter_row = UserProgress.objects.filter(user=request.user, chapter=chapter).first()
    return Response(
        {
            "section": UserChapterSectionProgressSerializer(row).data,
            "chapter_progress_percentage": chapter_row.progress_percentage if chapter_row else 0,
            "chapter_completed": chapter_row.is_completed if chapter_row else False,
        }
    )


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def subject_chapter_sections_progress(request, subject_id):
    """Bulk section marks for all chapters in a subject (sidebar)."""
    try:
        subject = Subject.objects.get(pk=subject_id, is_active=True)
    except Subject.DoesNotExist:
        return Response({"error": "Subject not found."}, status=status.HTTP_404_NOT_FOUND)

    chapter_ids = list(subject.chapters.filter(is_active=True).values_list("id", flat=True))
    mapping = section_progress_map(request.user, chapter_ids)
    chapters = []
    for ch_id in chapter_ids:
        sections = mapping.get(ch_id, {})
        chapters.append(
            {
                "chapter_id": ch_id,
                "sections": sections,
                "tabs_done": sum(
                    1 for k in UserChapterSectionProgress.TRACKED_FOR_CHAPTER_PERCENT if sections.get(k)
                ),
                "chapter_complete": all(
                    sections.get(k) for k in UserChapterSectionProgress.TRACKED_FOR_CHAPTER_PERCENT
                ),
            }
        )
    return Response({"subject_id": subject_id, "chapters": chapters})


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def subject_progress_list(request):
    """All subject progress rows for the current user."""
    rows = UserSubjectProgress.objects.filter(user=request.user).select_related("subject")
    return Response(UserSubjectProgressSerializer(rows, many=True).data)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def set_subject_progress(request, subject_id):
    """Mark a subject as done or not done; persists in user_subject_progress."""
    try:
        subject = Subject.objects.get(pk=subject_id, is_active=True)
    except Subject.DoesNotExist:
        return Response({"error": "Subject not found."}, status=status.HTTP_404_NOT_FOUND)

    done = request.data.get("is_marked_done")
    if done is None:
        done = request.data.get("done")
    if isinstance(done, str):
        done = done.lower() in ("1", "true", "yes", "done")
    else:
        done = bool(done)

    set_subject_marked_done(request.user, subject, done)
    record = refresh_subject_progress(request.user, subject)
    data = UserSubjectProgressSerializer(record).data
    data.update(subject_progress_payload(request.user, subject))
    return Response(data)


class UserProgressListView(generics.ListAPIView):
    """List all progress entries for the current user."""
    serializer_class = UserProgressSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None

    def get_queryset(self):
        return UserProgress.objects.filter(
            user=self.request.user
        ).select_related("chapter", "chapter__subject")
