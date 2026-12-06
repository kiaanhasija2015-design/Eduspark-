"""URL patterns for curriculum endpoints."""

from django.urls import path
from . import views, live_views

urlpatterns = [
    path("me/", views.my_curriculum, name="my-curriculum"),
    path("classes/", views.ClassListView.as_view(), name="class-list"),
    path("classes/<int:class_id>/boards/", views.boards_for_class, name="boards-for-class"),
    path("classes/<int:class_id>/boards/<int:board_id>/subjects/", views.subjects_for_board, name="subjects-for-board"),
    path("boards/<int:board_id>/subjects/", views.subjects_for_board, name="subjects-by-board"),
    path("subjects/<int:pk>/", views.SubjectDetailView.as_view(), name="subject-detail"),
    path("subjects/<int:subject_id>/chapters/", views.chapters_for_subject, name="chapters-for-subject"),
    path("chapters/<int:pk>/", views.ChapterDetailView.as_view(), name="chapter-detail"),
    # DB-free live endpoints (Ollama-only)
    path("live/subjects/", live_views.live_subjects, name="live-subjects"),
    path("live/chapters/", live_views.live_chapters, name="live-chapters"),
]
