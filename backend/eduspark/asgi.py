"""
ASGI config for EduSpark project.
"""
import os
from django.core.asgi import get_asgi_application

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "eduspark.settings")
application = get_asgi_application()
