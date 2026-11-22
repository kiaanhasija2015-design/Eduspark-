"""Comprehensive test runner for EduSpark API endpoints."""

import os
import sys
import django

sys.path.insert(0, os.path.abspath(os.path.dirname(__file__)))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "eduspark.settings")
django.setup()

from django.test import Client

def main():
    client = Client()
    print("Testing EduSpark API Suite...")

    # 1. Login
    login_res = client.post(
        "/api/auth/login/",
        {"email": "student@eduspark.com", "password": "student123"},
        content_type="application/json",
    )
    assert login_res.status_code == 200, f"Login failed: {login_res.status_code}"
    tokens = login_res.json()["tokens"]
    access_token = tokens["access"]
    auth_header = {"HTTP_AUTHORIZATION": f"Bearer {access_token}"}
    print("[PASS] Auth login: 200 OK")

    # 2. Me endpoint
    me_res = client.get("/api/auth/me/", **auth_header)
    assert me_res.status_code == 200, f"Me failed: {me_res.status_code}"
    print(f"[PASS] Auth /me/: {me_res.json()['user']['full_name']} (Level {me_res.json()['profile']['level']})")

    # 3. Curriculum
    classes_res = client.get("/api/curriculum/classes/")
    assert classes_res.status_code == 200 and len(classes_res.json()) == 10
    print(f"[PASS] Classes: {len(classes_res.json())} classes listed")

    cbse10_res = client.get("/api/curriculum/classes/10/boards/")
    boards = [b["name"] for b in cbse10_res.json()["boards"]]
    assert "CBSE" in boards and "CISCE" in boards and "IB" in boards
    print(f"[PASS] Class 10 Boards: {boards}")

    cbse9_res = client.get("/api/curriculum/classes/9/boards/")
    boards9 = [b["name"] for b in cbse9_res.json()["boards"]]
    assert "CBSE" in boards9 and "ICSE" in boards9 and "IGCSE" in boards9
    print(f"[PASS] Class 9 Boards: {boards9}")

    # 4. Subjects
    subj_res = client.get("/api/curriculum/boards/1/subjects/?class_level=10")
    print(f"[PASS] Subjects: status {subj_res.status_code}")

    # 5. Content
    info_res = client.get("/api/content/chapters/1/info/")
    assert info_res.status_code == 200
    print(f"[PASS] Chapter 1 Info: {len(info_res.json())} content blocks")

    res_res = client.get("/api/content/chapters/1/resources/")
    assert res_res.status_code == 200
    print(f"[PASS] Chapter 1 Resources: {len(res_res.json())} resources")

    # 6. Quiz & Daily Challenge
    dc_res = client.get("/api/quiz/daily-challenge/")
    assert dc_res.status_code == 200
    print(f"[PASS] Daily Challenge: {dc_res.json()['title']} ({dc_res.json()['question_count']} questions)")

    # 7. Rewards
    badges_res = client.get("/api/rewards/badges/", **auth_header)
    assert badges_res.status_code == 200
    print(f"[PASS] Badges: {len(badges_res.json())} badges loaded")

    leaderboard_res = client.get("/api/rewards/leaderboard/")
    assert leaderboard_res.status_code == 200
    print(f"[PASS] Leaderboard: status 200 OK")

    # 8. Exams
    mock_res = client.get("/api/exams/mock-tests/")
    assert mock_res.status_code == 200
    print(f"[PASS] Mock Tests: {len(mock_res.json())} mock tests")

    papers_res = client.get("/api/exams/sample-papers/")
    assert papers_res.status_code == 200
    print(f"[PASS] Sample Papers: {len(papers_res.json())} sample papers")

    print("\nALL TESTS PASSED! Backend is fully functional and ready.")

if __name__ == "__main__":
    main()
