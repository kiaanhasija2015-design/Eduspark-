"""Views for curriculum browsing: classes, boards, subjects, chapters."""

from django.db import models
from rest_framework import generics, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from .models import ClassLevel, Board, ClassBoard, Subject, Chapter
from .serializers import (
    ClassLevelSerializer,
    BoardSerializer,
    SubjectSerializer,
    SubjectDetailSerializer,
    ChapterSerializer,
)


class ClassListView(generics.ListAPIView):
    """List all class levels (1-10)."""
    queryset = ClassLevel.objects.filter(is_active=True)
    serializer_class = ClassLevelSerializer
    permission_classes = [AllowAny]
    pagination_class = None


@api_view(["GET"])
@permission_classes([AllowAny])
def boards_for_class(request, class_id):
    """Get available boards for a specific class."""
    try:
        class_level = ClassLevel.objects.get(id=class_id)
    except ClassLevel.DoesNotExist:
        return Response(
            {"error": "Class not found"}, status=status.HTTP_404_NOT_FOUND
        )

    class_boards = ClassBoard.objects.filter(
        class_level=class_level, is_active=True
    ).select_related("board")

    boards = [cb.board for cb in class_boards]
    serializer = BoardSerializer(boards, many=True)
    return Response(
        {
            "class": ClassLevelSerializer(class_level).data,
            "boards": serializer.data,
        }
    )


@api_view(["GET"])
@permission_classes([AllowAny])
def subjects_for_board(request, board_id, class_id=None):
    """Get subjects for a specific class-board combination."""
    target_class = class_id or request.query_params.get("class_id") or request.query_params.get("class_level")
    
    cb_filter = {"board_id": board_id, "is_active": True}
    if target_class:
        if str(target_class).isdigit():
            val = int(target_class)
            cb_qs = ClassBoard.objects.filter(board_id=board_id, is_active=True).filter(
                models.Q(class_level_id=val) | models.Q(class_level__number=val)
            )
            class_board = cb_qs.first()
        else:
            class_board = None
    else:
        class_board = ClassBoard.objects.filter(**cb_filter).first()

    if not class_board:
        return Response(
            {"error": "Class-Board combination not found"},
            status=status.HTTP_404_NOT_FOUND,
        )

    subjects = Subject.objects.filter(
        class_board=class_board, is_active=True
    ).prefetch_related("subsections")

    serializer = SubjectSerializer(subjects, many=True)
    return Response(
        {
            "class_name": class_board.class_level.name,
            "board_name": class_board.board.name,
            "subjects": serializer.data,
        }
    )


class SubjectDetailView(generics.RetrieveAPIView):
    """Get subject detail with all chapters."""
    queryset = Subject.objects.filter(is_active=True).prefetch_related(
        "chapters", "subsections"
    )
    serializer_class = SubjectDetailSerializer
    permission_classes = [AllowAny]


@api_view(["GET"])
@permission_classes([AllowAny])
def chapters_for_subject(request, subject_id):
    """List all chapters for a subject."""
    chapters = Chapter.objects.filter(
        subject_id=subject_id, is_active=True
    ).select_related("subsection")

    serializer = ChapterSerializer(chapters, many=True)
    return Response(serializer.data)


class ChapterDetailView(generics.RetrieveAPIView):
    """Get chapter detail."""
    queryset = Chapter.objects.filter(is_active=True)
    serializer_class = ChapterSerializer
    permission_classes = [AllowAny]
