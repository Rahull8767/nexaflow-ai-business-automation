"""Tests for 2.0 Catalogue, Search, Comparison, Admin CMS, and Contextual E2E Flow."""

from app.services.catalogue_service import seed_catalogue_data


def test_catalogue_search_compare_and_contextual_lead_e2e(client, db_session, admin_headers):
    seed_catalogue_data(db_session)

    # 1. Categories with real counts
    cats = client.get("/api/categories")
    assert cats.status_code == 200
    assert len(cats.json()) == 6
    assert sum(c["course_count"] for c in cats.json()) == 15

    # 2. Search for Python
    search_resp = client.get("/api/search?q=Python")
    assert search_resp.status_code == 200
    assert search_resp.json()["total"] >= 1
    assert any("Python" in c["title"] for c in search_resp.json()["courses"])

    # 3. Search suggestions
    sugg = client.get("/api/search/suggestions?q=Py")
    assert sugg.status_code == 200
    assert len(sugg.json()["suggestions"]) >= 1

    # 4. Open course detail
    course_resp = client.get("/api/courses/python-programming")
    assert course_resp.status_code == 200
    course = course_resp.json()
    assert course["title"] == "Python Programming"
    assert len(course["modules"]) >= 2

    # 5. Career pathway, internship, business service
    assert client.get("/api/career-pathways/ai-engineer").status_code == 200
    assert client.get("/api/internships/ai-llm-engineering").status_code == 200
    assert client.get("/api/business-services/ai-customer-assistants").status_code == 200

    # 6. Course comparison
    courses_list = client.get("/api/courses?page_size=2").json()["items"]
    cmp_resp = client.post(
        "/api/courses/compare",
        json={"course_ids": [courses_list[0]["id"], courses_list[1]["id"]]},
    )
    assert cmp_resp.status_code == 200
    assert len(cmp_resp.json()["courses"]) == 2

    # 7. Contextual course enquiry -> automation -> admin summary
    lead_resp = client.post(
        "/api/leads",
        json={
            "full_name": "Ananya Iyer",
            "email": "ananya@example.com",
            "interested_service": course["title"],
            "customer_type": "Student",
            "enquiry_message": "I want to enrol in Python Programming and start learning.",
            "preferred_contact_method": "Email",
            "source": "Course Page",
            "enquiry_type": "course",
            "entity_type": "course",
            "entity_id": course["id"],
            "skill_level": "Complete Beginner",
            "consent": True,
        },
    )
    assert lead_resp.status_code == 201
    assert lead_resp.json()["reference_id"].startswith("NX-")

    summary = client.get("/api/admin/dashboard/summary?range=30d", headers=admin_headers).json()
    assert summary["course_enquiries"] >= 1
    assert summary["total_published_courses"] == 15


def test_admin_course_publish_and_archive_visibility(client, db_session, admin_headers):
    seed_catalogue_data(db_session)
    cat_id = client.get("/api/categories").json()[0]["id"]

    created = client.post(
        "/api/admin/catalogue/courses",
        json={
            "slug": "rust-systems-workshop",
            "title": "Rust Systems Workshop",
            "description": "Hands-on demonstration workshop for systems programming in Rust.",
            "category_id": cat_id,
            "difficulty": "Intermediate",
            "status": "published",
        },
        headers=admin_headers,
    )
    assert created.status_code == 201
    course_id = created.json()["id"]

    # Discoverable when published
    assert any(
        c["slug"] == "rust-systems-workshop"
        for c in client.get("/api/search?q=Rust").json()["courses"]
    )

    # Hidden from public search & detail when archived
    archived = client.patch(
        f"/api/admin/catalogue/courses/{course_id}",
        json={"status": "archived"},
        headers=admin_headers,
    )
    assert archived.status_code == 200
    assert not any(
        c["slug"] == "rust-systems-workshop"
        for c in client.get("/api/search?q=Rust").json()["courses"]
    )
    assert client.get("/api/courses/rust-systems-workshop").status_code == 404
