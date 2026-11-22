"""URL patterns for content endpoints."""

from django.urls import path
from . import views

urlpatterns = [
    path("chapters/<int:chapter_id>/info/", views.chapter_info, name="chapter-info"),
    path("chapters/<int:chapter_id>/resources/", views.chapter_resources, name="chapter-resources"),
    path("notes/save/", views.save_note, name="save-note"),
    path("notes/saved/", views.SavedNotesListView.as_view(), name="saved-notes"),
    path("notes/<int:note_id>/delete/", views.delete_note, name="delete-note"),
    path("progress/update/", views.update_progress, name="update-progress"),
    path("progress/", views.UserProgressListView.as_view(), name="user-progress"),
]
