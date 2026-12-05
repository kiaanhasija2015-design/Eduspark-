"""URL routes for the exams app."""

from django.urls import path
from . import views

urlpatterns = [
    path("setup/", views.exam_setup, name="exam-setup"),
    path("mock-tests/generate/", views.generate_mock_test, name="mock-test-generate"),
    path("mock-tests/", views.mock_test_list, name="mock-test-list"),
    path("mock-tests/<int:test_id>/", views.mock_test_detail, name="mock-test-detail"),
    path(
        "mock-tests/<int:test_id>/attempt/",
        views.mock_test_attempt,
        name="mock-test-attempt",
    ),
    path("performance/", views.exam_performance, name="exam-performance"),
    path("sample-papers/", views.sample_paper_list, name="sample-paper-list"),
]
