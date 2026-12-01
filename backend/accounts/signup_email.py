"""Email OTP for signup verification."""

import logging
import secrets
from datetime import timedelta

from django.conf import settings
from django.contrib.auth.hashers import check_password, make_password
from django.core.mail import send_mail
from django.db import transaction
from django.utils import timezone

from .models import SignupEmailOTP, User

logger = logging.getLogger(__name__)

OTP_TTL = timedelta(minutes=10)
TOKEN_TTL = timedelta(minutes=30)
RESEND_COOLDOWN = timedelta(seconds=60)
MAX_VERIFY_ATTEMPTS = 5


def _normalize_email(email: str) -> str:
    return email.strip().lower()


def _generate_otp() -> str:
    return f"{secrets.randbelow(1_000_000):06d}"


def send_signup_otp(email: str) -> None:
    """Create or refresh a signup OTP and email it to the user."""
    normalized = _normalize_email(email)
    if User.objects.filter(email__iexact=normalized).exists():
        raise ValueError("An account with this email already exists. Sign in instead.")

    now = timezone.now()
    record = SignupEmailOTP.objects.filter(email=normalized, consumed_at__isnull=True).order_by("-created_at").first()

    if record and record.last_sent_at and now - record.last_sent_at < RESEND_COOLDOWN:
        wait = int((RESEND_COOLDOWN - (now - record.last_sent_at)).total_seconds())
        raise ValueError(f"Please wait {max(wait, 1)} seconds before requesting another code.")

    otp = _generate_otp()
    expires_at = now + OTP_TTL

    with transaction.atomic():
        if record and record.consumed_at is None:
            record.otp_hash = make_password(otp)
            record.otp_expires_at = expires_at
            record.verification_token = ""
            record.token_expires_at = None
            record.attempts = 0
            record.last_sent_at = now
            record.save(
                update_fields=[
                    "otp_hash",
                    "otp_expires_at",
                    "verification_token",
                    "token_expires_at",
                    "attempts",
                    "last_sent_at",
                ]
            )
        else:
            record = SignupEmailOTP.objects.create(
                email=normalized,
                otp_hash=make_password(otp),
                otp_expires_at=expires_at,
                last_sent_at=now,
            )

    subject = "Your EduSpark verification code"
    body = (
        f"Your verification code is: {otp}\n\n"
        f"This code expires in 10 minutes.\n\n"
        f"If you did not request this, you can ignore this email."
    )
    from_email = getattr(settings, "DEFAULT_FROM_EMAIL", "noreply@eduspark.local")

    try:
        send_mail(subject, body, from_email, [normalized], fail_silently=False)
    except Exception:
        logger.exception("Failed to send signup OTP to %s", normalized)
        raise ValueError("We could not send the verification email. Check server email settings and try again.") from None

    if settings.DEBUG:
        logger.info("Signup OTP for %s (dev): %s", normalized, otp)


def verify_signup_otp(email: str, otp: str) -> str:
    """Verify OTP; return a single-use verification token for registration."""
    normalized = _normalize_email(email)
    code = (otp or "").strip()
    if len(code) < 4:
        raise ValueError("Enter the verification code from your email.")

    record = (
        SignupEmailOTP.objects.filter(email=normalized, consumed_at__isnull=True)
        .order_by("-created_at")
        .first()
    )
    if not record:
        raise ValueError("Request a verification code first.")

    now = timezone.now()
    if record.otp_expires_at < now:
        raise ValueError("This code has expired. Request a new one.")

    if record.attempts >= MAX_VERIFY_ATTEMPTS:
        raise ValueError("Too many incorrect attempts. Request a new code.")

    if not check_password(code, record.otp_hash):
        record.attempts += 1
        record.save(update_fields=["attempts"])
        raise ValueError("Incorrect code. Try again or request a new one.")

    token = secrets.token_urlsafe(32)
    record.verification_token = token
    record.token_expires_at = now + TOKEN_TTL
    record.attempts = 0
    record.save(update_fields=["verification_token", "token_expires_at", "attempts"])
    return token


def _active_verification(email: str, token: str) -> SignupEmailOTP:
    normalized = _normalize_email(email)
    record = (
        SignupEmailOTP.objects.filter(
            email=normalized,
            verification_token=token,
            consumed_at__isnull=True,
        )
        .order_by("-created_at")
        .first()
    )
    if not record:
        raise ValueError("Email verification is invalid or expired. Verify your email again.")

    now = timezone.now()
    if not record.token_expires_at or record.token_expires_at < now:
        raise ValueError("Email verification has expired. Verify your email again.")

    return record


def assert_signup_verification(email: str, token: str) -> None:
    """Ensure registration has a valid, unconsumed verification token."""
    _active_verification(email, token)


def consume_signup_verification(email: str, token: str) -> None:
    """Mark a verified email token as used after successful registration."""
    record = _active_verification(email, token)
    record.consumed_at = timezone.now()
    record.save(update_fields=["consumed_at"])