"""URL patterns for quiz endpoints."""

from django.urls import path
from . import views

urlpatterns = [
    path("questions/", views.question_list, name="question-list"),
    path("generate/", views.generate_quiz, name="generate-quiz"),
    path("attempt/", views.submit_attempt, name="submit-attempt"),
    path("attempt/<int:attempt_id>/results/", views.attempt_results, name="attempt-results"),
    path("daily-challenge/", views.daily_challenge, name="daily-challenge"),
    path("daily-challenge/generate/", views.generate_daily_challenge, name="daily-challenge-generate"),
    path("daily-challenge/complete/", views.complete_daily_challenge, name="daily-challenge-complete"),
    path("important-questions/", views.important_questions, name="important-questions"),
]
