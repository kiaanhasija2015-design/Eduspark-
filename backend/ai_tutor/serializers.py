"""Serializers for AI tutor."""

from rest_framework import serializers
from .models import ChatSession, ChatMessage


class ChatMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChatMessage
        fields = ["id", "role", "content", "timestamp"]


class ChatSessionSerializer(serializers.ModelSerializer):
    last_message = serializers.SerializerMethodField()
    message_count = serializers.SerializerMethodField()

    class Meta:
        model = ChatSession
        fields = ["id", "title", "subject_context", "is_pinned", "created_at", "updated_at", "last_message", "message_count"]

    def get_last_message(self, obj):
        last = obj.messages.last()
        return last.content[:80] + "..." if last else None

    def get_message_count(self, obj):
        return obj.messages.count()


class ChatSessionDetailSerializer(ChatSessionSerializer):
    messages = ChatMessageSerializer(many=True, read_only=True)

    class Meta(ChatSessionSerializer.Meta):
        fields = ChatSessionSerializer.Meta.fields + ["messages"]


class SendMessageSerializer(serializers.Serializer):
    message = serializers.CharField()
    session_id = serializers.IntegerField(required=False)


class ExplainTopicSerializer(serializers.Serializer):
    topic = serializers.CharField(max_length=500)
    grade = serializers.IntegerField(min_value=1, max_value=10, required=False)
    board = serializers.CharField(max_length=10, required=False)
    subject = serializers.CharField(max_length=50, required=False)


class GenerateNotesSerializer(serializers.Serializer):
    topic = serializers.CharField(max_length=500)
    grade = serializers.IntegerField(min_value=1, max_value=10)
    board = serializers.CharField(max_length=10)
    subject = serializers.CharField(max_length=50)
