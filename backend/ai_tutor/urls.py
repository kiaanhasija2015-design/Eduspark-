"""URL patterns for AI tutor endpoints."""

from django.urls import path
from . import views

urlpatterns = [
    path("chat/", views.send_message, name="ai-chat"),
    path("sessions/", views.session_list, name="ai-sessions"),
    path("sessions/create/", views.create_session, name="ai-create-session"),
    path("sessions/<int:session_id>/", views.session_detail, name="ai-session-detail"),
    path("explain/", views.explain_topic, name="ai-explain"),
    path("generate-notes/", views.generate_notes, name="ai-generate-notes"),
]
