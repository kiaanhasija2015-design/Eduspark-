"""Views for AI Study Assistant: chat, explain, generate notes."""

from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import ChatSession, ChatMessage
from .serializers import (
    ChatMessageSerializer,
    ChatSessionSerializer,
    ChatSessionDetailSerializer,
    SendMessageSerializer,
    ExplainTopicSerializer,
    GenerateNotesSerializer,
)
from .gemini_client import chat_with_ai, generate_revision_notes


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def send_message(request):
    """Send a message to the AI tutor and get a response."""
    serializer = SendMessageSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    user_message = data["message"]
    session_id = data.get("session_id")

    # Get or create session
    if session_id:
        try:
            session = ChatSession.objects.get(id=session_id, user=request.user)
        except ChatSession.DoesNotExist:
            return Response(
                {"error": "Session not found"}, status=status.HTTP_404_NOT_FOUND
            )
    else:
        # Create new session with first message as title
        title = user_message[:60] + ("..." if len(user_message) > 60 else "")
        session = ChatSession.objects.create(user=request.user, title=title)

    # Save user message. History for the model excludes this turn;
    # chat_with_ai appends the current message itself.
    user_msg = ChatMessage.objects.create(session=session, role="user", content=user_message)

    history = list(
        session.messages.exclude(pk=user_msg.pk)
        .values("role", "content")
        .order_by("timestamp")
    )

    # Get user's grade/board context
    grade = None
    board = None
    if hasattr(request.user, "profile") and request.user.profile:
        profile = request.user.profile
        grade = profile.class_level.number if profile.class_level else None
        board = profile.board.name if profile.board else None

    # Get AI response
    ai_response = chat_with_ai(
        user_message,
        chat_history=history,
        grade=grade,
        board=board,
        subject=session.subject_context or None,
    )

    ai_msg = ChatMessage.objects.create(
        session=session, role="ai", content=ai_response
    )

    # Update session timestamp
    session.save(update_fields=["updated_at"])

    # Award XP for using AI tutor
    if hasattr(request.user, "profile"):
        from rewards.xp_utils import award_xp

        award_xp(request.user, 5, "ai_tutor", "AI tutor message")
        request.user.profile.update_streak()

    return Response({
        "session_id": session.id,
        "title": session.title,
        "user_message": ChatMessageSerializer(user_msg).data,
        "ai_response": ChatMessageSerializer(ai_msg).data,
    })


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def session_list(request):
    """List all chat sessions for the current user."""
    sessions = ChatSession.objects.filter(user=request.user)
    serializer = ChatSessionSerializer(sessions, many=True)
    return Response(serializer.data)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def session_detail(request, session_id):
    """Get a chat session with all messages."""
    try:
        session = ChatSession.objects.get(id=session_id, user=request.user)
    except ChatSession.DoesNotExist:
        return Response(
            {"error": "Session not found"}, status=status.HTTP_404_NOT_FOUND
        )

    serializer = ChatSessionDetailSerializer(session)
    return Response(serializer.data)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def create_session(request):
    """Create a new chat session."""
    title = request.data.get("title", "New Chat")
    subject_context = request.data.get("subject_context", "")

    session = ChatSession.objects.create(
        user=request.user,
        title=title,
        subject_context=subject_context,
    )

    # Add welcome message
    ChatMessage.objects.create(
        session=session,
        role="ai",
        content=f"Hi {request.user.full_name}! 👋 I'm SparkAI, your study assistant. What would you like to learn today?",
    )

    return Response(
        ChatSessionDetailSerializer(session).data,
        status=status.HTTP_201_CREATED,
    )


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def explain_topic(request):
    """Quick topic explanation without creating a session."""
    serializer = ExplainTopicSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    explanation = chat_with_ai(
        f"Explain the topic: {data['topic']}",
        grade=data.get("grade"),
        board=data.get("board"),
        subject=data.get("subject"),
    )

    return Response({"topic": data["topic"], "explanation": explanation})


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def generate_notes(request):
    """Generate AI revision notes for a topic."""
    serializer = GenerateNotesSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    notes = generate_revision_notes(
        grade=data["grade"],
        board=data["board"],
        subject=data["subject"],
        topic=data["topic"],
    )

    return Response({
        "topic": data["topic"],
        "notes": notes,
    })
