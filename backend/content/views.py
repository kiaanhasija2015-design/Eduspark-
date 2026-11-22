"""Views for content, resources, notes, and progress."""

from rest_framework import status, generics
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response

from .models import ContentBlock, Resource, SavedNote, UserProgress
from .serializers import (
    ContentBlockSerializer,
    ResourceSerializer,
    SavedNoteSerializer,
    CreateNoteSerializer,
    UserProgressSerializer,
)


@api_view(["GET"])
@permission_classes([AllowAny])
def chapter_info(request, chapter_id):
    """Get all content blocks (explanations, formulas, etc.) for a chapter."""
    blocks = ContentBlock.objects.filter(chapter_id=chapter_id).order_by("order")
    serializer = ContentBlockSerializer(blocks, many=True)
    return Response(serializer.data)


@api_view(["GET"])
@permission_classes([AllowAny])
def chapter_resources(request, chapter_id):
    """Get all resources (PDFs, worksheets, etc.) for a chapter."""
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
    progress = request.data.get("progress_percentage", 0)
    time_spent = request.data.get("time_spent_minutes", 0)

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
            request.user.profile.add_xp(50)
            request.user.profile.total_chapters_completed += 1
            request.user.profile.save(update_fields=["total_chapters_completed"])

    user_progress.save()
    return Response(UserProgressSerializer(user_progress).data)


class UserProgressListView(generics.ListAPIView):
    """List all progress entries for the current user."""
    serializer_class = UserProgressSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return UserProgress.objects.filter(
            user=self.request.user
        ).select_related("chapter", "chapter__subject")
