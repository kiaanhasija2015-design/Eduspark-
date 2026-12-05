"""Views for curriculum browsing: classes, boards, subjects, chapters."""

from django.db import models
from rest_framework import generics, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from accounts.models import StudentProfile
from curriculum.catalog import filter_for_stream, templates_for_class
from .models import Board, ClassLevel, ClassBoard, Subject, Chapter
from .serializers import (
    ClassLevelSerializer,
    BoardSerializer,
    SubjectSerializer,
    SubjectDetailSerializer,
    ChapterSerializer,
)


class ClassListView(generics.ListAPIView):
    """List class levels; authenticated students see only their class."""
    serializer_class = ClassLevelSerializer
    permission_classes = [AllowAny]
    pagination_class = None

    def get_queryset(self):
        qs = ClassLevel.objects.filter(is_active=True)
        user = self.request.user
        if user.is_authenticated:
            profile = StudentProfile.objects.filter(user=user).first()
            if profile and profile.class_number:
                qs = qs.filter(number=profile.class_number)
        return qs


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

    stream = request.query_params.get("stream", "")
    if request.user.is_authenticated:
        profile = StudentProfile.objects.filter(user=request.user).first()
        if profile and profile.stream:
            stream = profile.stream

    allowed_names = None
    if class_board.class_level.number >= 11:
        if not stream:
            stream = "Science"
        allowed = {
            t.name
            for t in filter_for_stream(
                templates_for_class(class_board.class_level.number),
                stream,
            )
        }
        allowed_names = allowed

    serializer = SubjectSerializer(subjects, many=True)
    subject_data = serializer.data
    if allowed_names is not None:
        subject_data = [s for s in subject_data if s["name"] in allowed_names]

    return Response(
        {
            "class_name": class_board.class_level.name,
            "board_name": class_board.board.name,
            "subjects": subject_data,
        }
    )


def _resolve_board_code(board_code: str) -> str:
    if not board_code:
        return "CBSE"
    if board_code.lower() == "state board":
        return "STATE"
    return board_code


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def my_curriculum(request):
    """Return the signed-in student's class, board, and subjects from the database."""
    profile = StudentProfile.objects.filter(user=request.user).select_related(
        "class_level", "board"
    ).first()
    if not profile or not profile.class_number:
        return Response(
            {"error": "Complete your profile with class and board first."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    board_code = _resolve_board_code(profile.board_code or (profile.board.name if profile.board else ""))
    board = profile.board or Board.objects.filter(name__iexact=board_code).first()
    if not board:
        return Response({"error": "Board not found in curriculum."}, status=status.HTTP_404_NOT_FOUND)

    class_level = profile.class_level or ClassLevel.objects.filter(number=profile.class_number).first()
    if not class_level:
        return Response({"error": "Class not found."}, status=status.HTTP_404_NOT_FOUND)

    class_board = ClassBoard.objects.filter(
        class_level=class_level, board=board, is_active=True
    ).first()
    if not class_board:
        return Response(
            {"error": "No curriculum for this class and board combination."},
            status=status.HTTP_404_NOT_FOUND,
        )

    subjects = list(
        Subject.objects.filter(class_board=class_board, is_active=True).order_by("order", "name")
    )
    stream = profile.stream or ""
    if class_level.number >= 11:
        stream = stream or "Science"
        allowed = {
            t.name for t in filter_for_stream(templates_for_class(class_level.number), stream)
        }
        subjects = [s for s in subjects if s.name in allowed]

    picked = [p for p in (profile.study_subjects or []) if p]
    if picked:
        prefer = {name: index for index, name in enumerate(picked)}
        subjects.sort(key=lambda s: (prefer.get(s.name, len(picked) + s.order), s.name))

    from content.progress_utils import subject_progress_payload

    subject_rows = []
    for subject in subjects:
        row = SubjectSerializer(subject).data
        row.update(subject_progress_payload(request.user, subject))
        subject_rows.append(row)

    return Response(
        {
            "class_level": ClassLevelSerializer(class_level).data,
            "board": BoardSerializer(board).data,
            "stream": stream,
            "subjects": subject_rows,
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
