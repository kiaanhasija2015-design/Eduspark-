"""
URL configuration for EduSpark Education platform.
"""

from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    path("admin/", admin.site.urls),
    # API endpoints
    path("api/auth/", include("accounts.urls")),
    path("api/curriculum/", include("curriculum.urls")),
    path("api/content/", include("content.urls")),
    path("api/quiz/", include("quiz.urls")),
    path("api/ai/", include("ai_tutor.urls")),
    path("api/rewards/", include("rewards.urls")),
    path("api/exams/", include("exams.urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

# Admin site customization
admin.site.site_header = "EduSpark Education Admin"
admin.site.site_title = "EduSpark Admin"
admin.site.index_title = "Platform Management"
