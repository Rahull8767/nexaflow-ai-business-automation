"""Tests for Admin Auth, Leads CRUD, CSV Injection Protection, Knowledge Base, and Analytics."""

from tests.conftest import TEST_ADMIN_EMAIL, TEST_ADMIN_PASSWORD


def test_admin_auth_and_protection(client):
    # Unauthenticated access blocked
    assert client.get("/api/admin/leads").status_code == 401
    assert client.get("/api/admin/dashboard/summary").status_code == 401

    # Wrong password rejected
    bad = client.post(
        "/api/auth/login",
        json={"email": TEST_ADMIN_EMAIL, "password": "WrongPassword!"},
    )
    assert bad.status_code == 401

    # Valid login & logout revokes session
    good = client.post(
        "/api/auth/login",
        json={"email": TEST_ADMIN_EMAIL, "password": TEST_ADMIN_PASSWORD},
    )
    assert good.status_code == 200
    token = good.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    assert client.get("/api/auth/me", headers=headers).status_code == 200
    assert client.post("/api/auth/logout", headers=headers).status_code == 200
    assert client.get("/api/auth/me", headers=headers).status_code == 401


def test_admin_lead_lifecycle_and_csv_export(client, admin_headers):
    # Create lead with formula-like name to test CSV injection protection
    create_resp = client.post(
        "/api/leads",
        json={
            "full_name": "=cmd|' /C calc'!A0",
            "email": "formula@example.com",
            "interested_service": "Python Programming",
            "customer_type": "Student",
            "enquiry_message": "Testing lead management and CSV export.",
            "preferred_contact_method": "Email",
            "source": "Contact form",
            "consent": True,
        },
    )
    assert create_resp.status_code == 201
    lead_id = create_resp.json()["id"]

    # Update status
    patch_resp = client.patch(
        f"/api/admin/leads/{lead_id}",
        json={"status": "Converted"},
        headers=admin_headers,
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["status"] == "Converted"

    # Add note
    note_resp = client.post(
        f"/api/admin/leads/{lead_id}/notes",
        json={"content": "Followed up via email."},
        headers=admin_headers,
    )
    assert note_resp.status_code == 201

    # Export CSV & verify formula neutralization
    csv_resp = client.get("/api/admin/leads/export", headers=admin_headers)
    assert csv_resp.status_code == 200
    assert "'=cmd" in csv_resp.text

    # Dashboard & Analytics reflect real DB values
    dash = client.get("/api/admin/dashboard/summary?range=30d", headers=admin_headers).json()
    assert dash["total_leads"] >= 1
    assert dash["converted_leads"] >= 1

    analytics = client.get("/api/admin/analytics?range=30d", headers=admin_headers).json()
    assert analytics["total_leads"] >= 1

    # Delete lead
    del_resp = client.delete(f"/api/admin/leads/{lead_id}", headers=admin_headers)
    assert del_resp.status_code == 204
    assert client.get(f"/api/admin/leads/{lead_id}", headers=admin_headers).status_code == 404


def test_admin_knowledge_crud(client, admin_headers):
    created = client.post(
        "/api/admin/knowledge",
        json={
            "title": "Cloud DevOps Workshop",
            "category": "Courses",
            "content": "Hands-on workshop covering Docker, CI/CD, and cloud deployments.",
            "keywords": ["devops", "docker", "cloud"],
            "is_active": True,
        },
        headers=admin_headers,
    )
    assert created.status_code == 201
    entry_id = created.json()["id"]

    updated = client.patch(
        f"/api/admin/knowledge/{entry_id}",
        json={"is_active": False},
        headers=admin_headers,
    )
    assert updated.status_code == 200
    assert updated.json()["is_active"] is False

    deleted = client.delete(f"/api/admin/knowledge/{entry_id}", headers=admin_headers)
    assert deleted.status_code == 204
