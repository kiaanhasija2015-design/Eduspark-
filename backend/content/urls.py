"""URL patterns for content endpoints."""

from django.urls import path
from . import views, live_views

urlpatterns = [
    path("chapters/<int:chapter_id>/info/", views.chapter_info, name="chapter-info"),
    path("chapters/<int:chapter_id>/resources/", views.chapter_resources, name="chapter-resources"),
    # DB-free live endpoints (Ollama-only)
    path("live/info/", live_views.live_chapter_info, name="live-chapter-info"),
    path("live/questions/", live_views.live_chapter_questions, name="live-chapter-questions"),
    path("notes/save/", views.save_note, name="save-note"),
    path("notes/saved/", views.SavedNotesListView.as_view(), name="saved-notes"),
    path("notes/<int:note_id>/", views.delete_note, name="delete-note"),
    path("notes/<int:note_id>/delete/", views.delete_note, name="delete-note-legacy"),
    path("progress/update/", views.update_progress, name="update-progress"),
    path("progress/", views.UserProgressListView.as_view(), name="user-progress"),
    path("subjects/progress/", views.subject_progress_list, name="subject-progress-list"),
    path("subjects/<int:subject_id>/progress/", views.set_subject_progress, name="set-subject-progress"),
    path(
        "subjects/<int:subject_id>/chapters/sections/",
        views.subject_chapter_sections_progress,
        name="subject-chapter-sections-progress",
    ),
    path(
        "chapters/<int:chapter_id>/sections/progress/",
        views.chapter_section_progress,
        name="chapter-section-progress",
    ),
]
