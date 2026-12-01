"""Resolve subject names available for a class, board, and optional stream."""

from .catalog import filter_for_stream, templates_for_class
from .models import Board, ClassBoard, ClassLevel, Subject


def resolve_board_name(board_code: str) -> str:
    if not board_code:
        return "CBSE"
    low = board_code.strip().lower()
    if low == "state board":
        return "STATE"
    return board_code.strip()


def subject_names_for_class_board(class_number: int, board_code: str, stream: str = "") -> list[str]:
    """Return sorted subject names offered for this class-board (and stream if XI–XII)."""
    board = Board.objects.filter(name__iexact=resolve_board_name(board_code)).first()
    class_level = ClassLevel.objects.filter(number=class_number).first()
    if not board or not class_level:
        return []

    class_board = ClassBoard.objects.filter(
        class_level=class_level, board=board, is_active=True
    ).first()
    if not class_board:
        return []

    names = list(
        Subject.objects.filter(class_board=class_board, is_active=True)
        .order_by("order", "name")
        .values_list("name", flat=True)
    )

    if class_number >= 11:
        allowed = {
            t.name
            for t in filter_for_stream(templates_for_class(class_number), stream or "Science")
        }
        names = [name for name in names if name in allowed]

    return names