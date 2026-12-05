"""
Serializers for user authentication, registration, and profile management.
"""

from django.core.exceptions import ValidationError as DjangoValidationError
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from .models import User, StudentProfile
from .password_validation import password_strength_error


ROMAN_BY_NUMBER = {
    1: "I",
    2: "II",
    3: "III",
    4: "IV",
    5: "V",
    6: "VI",
    7: "VII",
    8: "VIII",
    9: "IX",
    10: "X",
    11: "XI",
    12: "XII",
}
NUMBER_BY_ROMAN = {roman: number for number, roman in ROMAN_BY_NUMBER.items()}

BOARD_NAMES = {
    "cbse": "CBSE",
    "icse": "ICSE",
    "igcse": "IGCSE",
    "ib": "IB",
    "cisce": "CISCE",
    "state board": "STATE",
}

STREAMS = {
    "science": "Science",
    "commerce": "Commerce",
    "humanities": "Humanities",
    "vocational": "Vocational",
}

FAVOURITE_SUBJECTS = {
    "mathematics": "Mathematics",
    "science": "Science",
    "physics": "Physics",
    "chemistry": "Chemistry",
    "biology": "Biology",
    "english": "English",
    "hindi": "Hindi",
    "social science": "Social Science",
    "history": "History",
    "geography": "Geography",
    "computer science": "Computer Science",
    "accountancy": "Accountancy",
    "economics": "Economics",
    "business studies": "Business Studies",
    "sanskrit": "Sanskrit",
    "art": "Art",
}

STUDY_GOALS = {
    "school studies": "School studies",
    "board exams": "Board exams",
    "homework help": "Homework help",
    "concept clarity": "Concept clarity",
    "olympiads": "Olympiads",
}


def _required(label):
    return {
        "required": f"{label} is required.",
        "blank": f"{label} is required.",
        "null": f"{label} is required.",
    }


class RegisterSerializer(serializers.Serializer):
    """Create a student account with class, board, and study preferences."""

    full_name = serializers.CharField(
        max_length=150,
        trim_whitespace=True,
        error_messages=_required("Name"),
    )
    email = serializers.EmailField(
        error_messages={
            **_required("Email"),
            "invalid": "Enter a valid email address.",
        }
    )
    password = serializers.CharField(
        write_only=True,
        min_length=8,
        error_messages={
            **_required("Password"),
            "min_length": "Password must be at least 8 characters.",
        },
    )
    password_confirm = serializers.CharField(
        write_only=True,
        error_messages=_required("Confirm password"),
    )
    bio = serializers.CharField(
        max_length=400,
        trim_whitespace=True,
        error_messages={
            **_required("Bio"),
            "max_length": "Bio must be 400 characters or fewer.",
        },
    )
    class_roman = serializers.CharField(
        trim_whitespace=True,
        error_messages=_required("Class"),
    )
    board_code = serializers.CharField(
        trim_whitespace=True,
        error_messages=_required("Board"),
    )
    stream = serializers.CharField(
        required=False,
        allow_blank=True,
        trim_whitespace=True,
    )
    study_subjects = serializers.ListField(
        child=serializers.CharField(trim_whitespace=True),
        min_length=1,
        error_messages={
            "min_length": "Pick at least one subject you want to study.",
            "required": "Pick at least one subject you want to study.",
        },
    )
    study_goal = serializers.CharField(
        trim_whitespace=True,
        error_messages=_required("Study goal"),
    )
    email_verification_token = serializers.CharField(
        write_only=True,
        error_messages=_required("Email verification"),
    )

    def validate_full_name(self, value):
        if len(value) < 2:
            raise serializers.ValidationError("Name must be at least 2 characters.")
        return value

    def validate_email(self, value):
        email = value.strip().lower()
        if User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError(
                "An account with this email already exists. Sign in instead."
            )
        return email

    def validate_password(self, value):
        message = password_strength_error(value)
        if message:
            raise serializers.ValidationError(message)
        user = User(
            email=(self.initial_data.get("email") or "").strip().lower(),
            full_name=(self.initial_data.get("full_name") or "").strip(),
        )
        try:
            validate_password(value, user=user)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(list(exc.messages))
        return value

    def validate_bio(self, value):
        if len(value) < 8:
            raise serializers.ValidationError("Tell us a little more in your bio.")
        return value

    def validate_class_roman(self, value):
        roman = value.strip().upper()
        if roman not in NUMBER_BY_ROMAN:
            raise serializers.ValidationError("Choose a class from I to XII.")
        return roman

    def validate_board_code(self, value):
        canonical = BOARD_NAMES.get(value.strip().lower())
        if not canonical:
            raise serializers.ValidationError(
                "Choose a board: CBSE, ICSE, IGCSE, IB, CISCE, or State Board."
            )
        return canonical

    def validate_study_subjects(self, value):
        cleaned = []
        seen = set()
        for item in value:
            name = (item or "").strip()
            if not name:
                continue
            key = name.lower()
            if key in seen:
                continue
            seen.add(key)
            cleaned.append(name)
        if not cleaned:
            raise serializers.ValidationError("Pick at least one subject you want to study.")
        return cleaned

    def validate_study_goal(self, value):
        canonical = STUDY_GOALS.get(value.strip().lower())
        if not canonical:
            raise serializers.ValidationError("Choose what you want EduSpark to help with.")
        return canonical

    def validate(self, data):
        if data["password"] != data["password_confirm"]:
            raise serializers.ValidationError(
                {"password_confirm": "Passwords do not match."}
            )

        from .signup_email import assert_signup_verification

        token = (data.get("email_verification_token") or "").strip()
        if not token:
            raise serializers.ValidationError(
                {"email_verification_token": "Verify your email before creating an account."}
            )
        try:
            assert_signup_verification(data["email"], token)
        except ValueError as exc:
            raise serializers.ValidationError({"email_verification_token": str(exc)}) from exc

        class_number = NUMBER_BY_ROMAN[data["class_roman"]]
        stream_raw = (data.get("stream") or "").strip()
        if class_number >= 10:
            canonical = STREAMS.get(stream_raw.lower())
            if not canonical:
                raise serializers.ValidationError(
                    {
                        "stream": "Classes X, XI, and XII need a stream: Science, Commerce, Humanities, or Vocational."
                    }
                )
            data["stream"] = canonical
        elif stream_raw:
            raise serializers.ValidationError(
                {"stream": "Stream is only asked for Classes X, XI, and XII."}
            )
        else:
            data["stream"] = ""

        study_subjects = data.get("study_subjects") or []
        from curriculum.subject_options import subject_names_for_class_board

        allowed = set(
            subject_names_for_class_board(
                class_number,
                data["board_code"],
                data.get("stream") or "",
            )
        )
        if not allowed:
            raise serializers.ValidationError(
                {"study_subjects": "No subjects found for this class and board. Run seed_curriculum (Ollama + Llama) first."}
            )
        invalid = [s for s in study_subjects if s not in allowed]
        if invalid:
            raise serializers.ValidationError(
                {
                    "study_subjects": f"These subjects are not offered for your class: {', '.join(invalid)}."
                }
            )

        data["class_number"] = class_number
        data["favourite_subject"] = study_subjects[0]
        return data

    def create(self, validated_data):
        from curriculum.models import Board, ClassLevel

        from .signup_email import consume_signup_verification

        verification_token = validated_data.pop("email_verification_token").strip()
        validated_data.pop("password_confirm")
        password = validated_data.pop("password")
        class_number = validated_data.pop("class_number")
        study_subjects = validated_data.pop("study_subjects")
        profile_fields = {
            "bio": validated_data.pop("bio"),
            "class_roman": validated_data.pop("class_roman"),
            "class_number": class_number,
            "board_code": validated_data.pop("board_code"),
            "stream": validated_data.pop("stream"),
            "favourite_subject": validated_data.pop("favourite_subject"),
            "study_subjects": study_subjects,
            "study_goal": validated_data.pop("study_goal"),
        }
        user = User.objects.create_user(
            email=validated_data["email"],
            password=password,
            full_name=validated_data["full_name"],
            role="student",
        )
        StudentProfile.objects.create(
            user=user,
            class_level=ClassLevel.objects.filter(number=class_number).first(),
            board=Board.objects.filter(name__iexact=profile_fields["board_code"]).first(),
            friends_discoverable=True,
            **profile_fields,
        )
        consume_signup_verification(user.email, verification_token)
        user.is_email_verified = True
        user.save(update_fields=["is_email_verified"])
        return user


class SignupSendOtpSerializer(serializers.Serializer):
    email = serializers.EmailField()

    def validate_email(self, value):
        return value.strip().lower()


class SignupVerifyOtpSerializer(serializers.Serializer):
    email = serializers.EmailField()
    otp = serializers.CharField(max_length=6, trim_whitespace=True)

    def validate_email(self, value):
        return value.strip().lower()


class LoginSerializer(serializers.Serializer):
    """Serializer for email/password login."""

    email = serializers.EmailField(
        error_messages={
            **_required("Email"),
            "invalid": "Enter a valid email address.",
        }
    )
    password = serializers.CharField(error_messages=_required("Password"))

    def validate_email(self, value):
        return value.strip().lower()

    def validate(self, data):
        try:
            user = User.objects.get(email__iexact=data["email"])
        except User.DoesNotExist:
            raise serializers.ValidationError(
                {"email": "No account found with this email. Please sign up."}
            )
        if not user.is_active:
            raise serializers.ValidationError(
                {"email": "This account has been disabled. Contact support if this is a mistake."}
            )
        if not user.check_password(data["password"]):
            raise serializers.ValidationError({"password": "Incorrect password."})
        data["user"] = user
        return data


class GoogleLoginSerializer(serializers.Serializer):
    """Serializer for Google OAuth login."""

    token = serializers.CharField()


class UserSerializer(serializers.ModelSerializer):
    """Serializer for user details."""

    class Meta:
        model = User
        fields = [
            "id", "email", "full_name", "role", "avatar_url",
            "is_email_verified", "date_joined",
        ]
        read_only_fields = ["id", "email", "date_joined"]


class StudentProfileSerializer(serializers.ModelSerializer):
    """Serializer for student profile with gamification stats."""

    user = UserSerializer(read_only=True)
    class_name = serializers.SerializerMethodField()
    board_name = serializers.SerializerMethodField()

    class Meta:
        model = StudentProfile
        fields = [
            "id", "user", "bio", "class_number", "class_roman", "class_name",
            "board_code", "board_name", "stream", "favourite_subject", "study_subjects", "study_goal",
            "xp_points", "coins", "level", "daily_xp_goal", "daily_streak",
            "longest_streak", "total_study_time_minutes",
            "total_questions_solved", "total_chapters_completed",
            "created_at", "updated_at",
        ]
        read_only_fields = [
            "xp_points", "coins", "level", "daily_xp_goal", "daily_streak",
            "longest_streak", "total_study_time_minutes",
            "total_questions_solved", "total_chapters_completed",
        ]

    def get_class_name(self, obj):
        if obj.class_roman:
            return f"Class {obj.class_roman}"
        if obj.class_level_id:
            return obj.class_level.name
        return None

    def get_board_name(self, obj):
        if obj.board_code:
            return obj.board_code
        if obj.board_id:
            return obj.board.name
        return None


class UpdateProfileSerializer(serializers.Serializer):
    """Serializer for updating user profile and academic info."""

    full_name = serializers.CharField(required=False)
    avatar_url = serializers.URLField(required=False, allow_blank=True)
    bio = serializers.CharField(required=False, allow_blank=True, max_length=400)
    class_level_id = serializers.IntegerField(required=False)
    board_id = serializers.IntegerField(required=False)
