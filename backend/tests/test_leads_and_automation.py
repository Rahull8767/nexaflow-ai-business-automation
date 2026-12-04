"""Tests for Lead Capture, Rule-Based Scoring, Idempotency, and Automation Workflow."""


def test_lead_submission_scoring_and_workflow(client, admin_headers):
    payload = {
        "full_name": "Priya Nair",
        "email": "priya.nair@example.com",
        "phone": "+91 98765 43210",
        "interested_service": "AI & Machine Learning Training",
        "customer_type": "Student",
        "enquiry_message": (
            "I want to enrol in the AI & Machine Learning Training and would like to "
            "speak with your team about the upcoming batch."
        ),
        "preferred_contact_method": "Phone",
        "source": "Chatbot",
        "consent": True,
        "idempotency_key": "idem-key-001",
    }

    resp = client.post("/api/leads", json=payload)
    assert resp.status_code == 201
    data = resp.json()
    assert data["reference_id"].startswith("NX-")
    # +35 (enrol) +25 (speak/team) +15 (service) +10 (phone) +15 (detailed >= 40 chars) = 100
    assert data["score"] == 100
    assert data["priority"] == "Hot"
    assert data["status"] == "New"

    # Idempotency check: repeating same key returns identical response without duplicate lead
    dup_resp = client.post("/api/leads", json=payload)
    assert dup_resp.status_code == 201
    assert dup_resp.json()["reference_id"] == data["reference_id"]

    # Verify workflow steps persisted
    wf_resp = client.get(f"/api/admin/workflows/{data['workflow_id']}", headers=admin_headers)
    assert wf_resp.status_code == 200
    wf = wf_resp.json()
    assert wf["status"] == "Completed"
    step_map = {s["step_name"]: s["status"] for s in wf["steps"]}
    assert step_map["lead_received"] == "Success"
    assert step_map["lead_score_calculated"] == "Success"
    assert step_map["priority_assigned"] == "Success"
    assert step_map["admin_notification"] == "Skipped"
    assert step_map["activity_recorded"] == "Success"


def test_lead_validation_errors(client):
    base = {
        "full_name": "Test User",
        "email": "invalid-email",
        "interested_service": "Python Programming",
        "customer_type": "Student",
        "enquiry_message": "Hello I want to learn Python.",
        "preferred_contact_method": "Email",
        "source": "Website",
        "consent": True,
    }
    assert client.post("/api/leads", json=base).status_code == 422

    # Missing consent
    base["email"] = "valid@example.com"
    base["consent"] = False
    assert client.post("/api/leads", json=base).status_code == 422

    # Phone preferred without phone number
    base["consent"] = True
    base["preferred_contact_method"] = "Phone"
    assert client.post("/api/leads", json=base).status_code == 422


def test_workflow_retry_on_failed_email(client, admin_headers, monkeypatch):
    # Simulate email enabled but failing on first run, then succeeding on retry
    call_count = {"admin": 0}

    def failing_admin_email(**kwargs):
        call_count["admin"] += 1
        if call_count["admin"] == 1:
            return "Failed", "Simulated SMTP/Resend outage"
        return "Success", None

    monkeypatch.setattr("app.services.automation_service.send_admin_lead_notification", failing_admin_email)
    monkeypatch.setattr(
        "app.services.automation_service.send_customer_acknowledgement",
        lambda **kwargs: ("Success", None),
    )

    resp = client.post(
        "/api/leads",
        json={
            "full_name": "Rohan Verma",
            "email": "rohan@example.com",
            "interested_service": "Business Automation Solutions",
            "customer_type": "Business owner",
            "enquiry_message": "Looking to automate our lead pipeline.",
            "preferred_contact_method": "Email",
            "source": "Website",
            "consent": True,
        },
    )
    assert resp.status_code == 201
    wf_id = resp.json()["workflow_id"]

    wf = client.get(f"/api/admin/workflows/{wf_id}", headers=admin_headers).json()
    assert wf["status"] == "Partially Completed"

    retried = client.post(f"/api/admin/workflows/{wf_id}/retry", headers=admin_headers)
    assert retried.status_code == 200
    assert retried.json()["status"] == "Completed"
    admin_step = next(s for s in retried.json()["steps"] if s["step_name"] == "admin_notification")
    assert admin_step["status"] == "Success"
    assert admin_step["retry_count"] == 1
