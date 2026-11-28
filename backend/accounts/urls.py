"""URL patterns for accounts/auth endpoints."""

from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from . import views

urlpatterns = [
    path("register/", views.register_view, name="register"),
    path("login/", views.login_view, name="login"),
    path("login/google/", views.google_login_view, name="google-login"),
    path("google/config/", views.google_config_view, name="google-config"),
    path("token/refresh/", TokenRefreshView.as_view(), name="token-refresh"),
    path("me/", views.me_view, name="me"),
    path("session/", views.session_view, name="session"),
    path("logout/", views.logout_view, name="logout"),
]
