"""URL patterns for rewards endpoints."""

from django.urls import path
from . import views

urlpatterns = [
    path("dashboard/", views.dashboard, name="dashboard"),
    path("stats/", views.user_stats, name="user-stats"),
    path("badges/", views.badge_list, name="badge-list"),
    path("leaderboard/", views.leaderboard, name="leaderboard"),
    path("claim-daily/", views.claim_daily_reward, name="claim-daily"),
    path("history/", views.xp_history, name="xp-history"),
]
