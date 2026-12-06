"""DB-free curriculum views — subjects from catalog, chapters from Ollama."""

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from .catalog import BOARDS_BY_CLASS, filter_for_stream, templates_for_class


@api_view(["GET"])
@permission_classes([AllowAny])
def live_subjects(request):
    """Return subjects for a class+board from the in-code catalog. No DB."""
    try:
        class_num = int(request.query_params.get("class_num", 10))
    except (TypeError, ValueError):
        class_num = 10
    board = request.query_params.get("board", "CBSE")
    stream = request.query_params.get("stream", "")

    templates = templates_for_class(class_num)
    if class_num >= 11:
        stream = stream or "Science"
        templates = filter_for_stream(templates, stream)

    subjects = []
    for idx, tpl in enumerate(templates):
        subjects.append({
            "id": idx,
            "name": tpl.name,
            "subject_type": tpl.subject_type,
            "icon": tpl.icon,
            "color": tpl.color,
            "gradient": tpl.gradient,
            "description": tpl.description,
            "total_chapters": tpl.chapter_count,
        })

    return Response({
        "class_num": class_num,
        "board": board,
        "stream": stream,
        "subjects": subjects,
    })


@api_view(["GET"])
@permission_classes([AllowAny])
def live_chapters(request):
    """Generate chapter titles from Ollama for a class+board+subject. No DB."""
    try:
        class_num = int(request.query_params.get("class_num", 10))
    except (TypeError, ValueError):
        class_num = 10
    board = request.query_params.get("board", "CBSE")
    subject_name = request.query_params.get("subject", "")
    stream = request.query_params.get("stream", "")

    if not subject_name:
        return Response({"error": "subject is required."}, status=400)

    templates = templates_for_class(class_num)
    tpl = next((t for t in templates if t.name == subject_name), None)
    count = tpl.chapter_count if tpl else 10

    from content.chapter_llama import generate_subject_chapter_titles

    titles = generate_subject_chapter_titles(
        subject_name=subject_name,
        board_name=board,
        class_num=class_num,
        count=count,
        stream_hint=stream,
    )

    if not titles:
        titles = [f"{subject_name} — Unit {i + 1}" for i in range(count)]

    chapters = []
    for i, title in enumerate(titles):
        chapters.append({
            "id": i + 1,
            "title": title,
            "description": f"Study notes for {title}.",
            "chapter_number": i + 1,
            "difficulty": "medium",
            "estimated_time_minutes": 35,
        })

    return Response(chapters)
