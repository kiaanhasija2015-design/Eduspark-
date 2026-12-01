"""Search students by tag and manage mutual friendships."""

from django.db import transaction
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .discoverability import is_friends_discoverable
from .models import Friendship, StudentProfile
from .tags import find_user_by_tag, student_tag


def _discoverable_or_404(user):
    if user is None:
        return None, "No student found with that tag."
    if not is_friends_discoverable(user):
        return None, "No student found with that tag."
    return user, None


def _class_label(profile):
    if profile is None:
        return "Class not set"
    if profile.class_roman:
        return f"Class {profile.class_roman}"
    if profile.class_number:
        return f"Class {profile.class_number}"
    return "Class not set"


def _board_label(profile):
    if profile is None or not profile.board_code:
        return "Board not set"
    if profile.board_code == "STATE":
        return "State Board"
    return profile.board_code


def friend_card(user, *, is_friend, is_self):
    profile = getattr(user, "profile", None)
    return {
        "id": user.id,
        "full_name": user.full_name,
        "tag": student_tag(user),
        "class_label": _class_label(profile),
        "board_label": _board_label(profile),
        "level": profile.level if profile else 1,
        "xp_points": profile.xp_points if profile else 0,
        "daily_streak": profile.daily_streak if profile else 0,
        "is_friend": is_friend,
        "is_self": is_self,
    }


def friend_profile(user):
    profile = getattr(user, "profile", None)
    card = friend_card(user, is_friend=True, is_self=False)
    rank = None
    if profile is not None:
        rank = StudentProfile.objects.filter(xp_points__gt=profile.xp_points).count() + 1
    card.update(
        {
            "bio": profile.bio if profile else "",
            "stream": profile.stream if profile else "",
            "favourite_subject": profile.favourite_subject if profile else "",
            "study_subjects": list(profile.study_subjects or []) if profile else [],
            "study_goal": profile.study_goal if profile else "",
            "longest_streak": profile.longest_streak if profile else 0,
            "total_study_time_minutes": profile.total_study_time_minutes if profile else 0,
            "total_questions_solved": profile.total_questions_solved if profile else 0,
            "total_chapters_completed": profile.total_chapters_completed if profile else 0,
            "rank": rank,
        }
    )
    return card


def _friends_queryset(user):
    return (
        Friendship.objects.filter(user=user)
        .select_related("friend__profile")
        .order_by("friend__full_name")
    )


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def friends_view(request):
    """List friends, or add one by student tag."""
    if request.method == "GET":
        rows = _friends_queryset(request.user).filter(friend__profile__friends_discoverable=True)
        return Response(
            {
                "my_tag": student_tag(request.user),
                "friends": [
                    friend_card(row.friend, is_friend=True, is_self=False) for row in rows
                ],
            }
        )

    raw_tag = request.data.get("tag", "")
    if not isinstance(raw_tag, str):
        return Response({"tag": "Enter a student tag like #STU20260005."}, status=status.HTTP_400_BAD_REQUEST)

    other, error = find_user_by_tag(raw_tag)
    if other is None:
        code = status.HTTP_400_BAD_REQUEST if error and "like" in error else status.HTTP_404_NOT_FOUND
        return Response({"tag": error}, status=code)
    other, hidden = _discoverable_or_404(other)
    if other is None:
        return Response({"tag": hidden}, status=status.HTTP_404_NOT_FOUND)

    if other.id == request.user.id:
        return Response(
            {"tag": "That tag is yours. Share it so classmates can add you."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    with transaction.atomic():
        _, created = Friendship.objects.get_or_create(user=request.user, friend=other)
        Friendship.objects.get_or_create(user=other, friend=request.user)

    return Response(
        {
            "created": created,
            "message": "Friend added." if created else "You're already friends.",
            "friend": friend_card(other, is_friend=True, is_self=False),
        },
        status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
    )


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def friend_search_view(request):
    """Look up one student by their unique tag."""
    other, error = find_user_by_tag(request.query_params.get("tag", ""))
    if other is None:
        code = status.HTTP_400_BAD_REQUEST if error and "like" in error else status.HTTP_404_NOT_FOUND
        return Response({"tag": error}, status=code)
    other, hidden = _discoverable_or_404(other)
    if other is None:
        return Response({"tag": hidden}, status=status.HTTP_404_NOT_FOUND)

    is_self = other.id == request.user.id
    is_friend = (not is_self) and Friendship.objects.filter(user=request.user, friend=other).exists()
    return Response({"result": friend_card(other, is_friend=is_friend, is_self=is_self)})


@api_view(["GET", "DELETE"])
@permission_classes([IsAuthenticated])
def friend_detail_view(request, user_id):
    """Open or remove a friend. Profiles are only available after you add them."""
    friendship = (
        Friendship.objects.filter(user=request.user, friend_id=user_id)
        .select_related("friend__profile")
        .first()
    )
    if friendship is None:
        return Response(
            {"error": "Add this student before opening their profile."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if request.method == "DELETE":
        Friendship.objects.filter(user=request.user, friend_id=user_id).delete()
        Friendship.objects.filter(user_id=user_id, friend=request.user).delete()
        return Response({"message": "Friend removed."})

    return Response(friend_profile(friendship.friend))
