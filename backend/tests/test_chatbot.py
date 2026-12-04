"""Tests for AI Chatbot module, conversation ownership, and Gemini failure handling."""

from app.schemas.chat import AIResponseSchema


def test_create_conversation_and_get_messages(client):
    resp = client.post("/api/chat/conversations")
    assert resp.status_code == 201
    data = resp.json()
    assert data["conversation_id"].startswith("conv_")
    assert data["session_token"]
    assert "NexaFlow AI" in data["welcome_message"]

    msg_resp = client.get(
        f"/api/chat/conversations/{data['conversation_id']}/messages",
        headers={"X-Session-Token": data["session_token"]},
    )
    assert msg_resp.status_code == 200
    assert len(msg_resp.json()["messages"]) == 1


def test_unauthorized_conversation_access_blocked(client):
    resp = client.post("/api/chat/conversations")
    conv_id = resp.json()["conversation_id"]

    no_token = client.get(f"/api/chat/conversations/{conv_id}/messages")
    assert no_token.status_code == 403

    wrong_token = client.get(
        f"/api/chat/conversations/{conv_id}/messages",
        headers={"X-Session-Token": "wrong-session-token-123456"},
    )
    assert wrong_token.status_code == 403


def test_chat_message_business_and_followup(client, monkeypatch):
    def fake_generate(user_message, history, knowledge_entries, **kwargs):
        assert len(knowledge_entries) > 0
        if "how long" in user_message.lower():
            assert any("AI" in m.content for m in history)
            return (
                AIResponseSchema(
                    reply="Course duration details are shared by our team upon enquiry.",
                    intent="course_enquiry",
                    interested_service="AI & Machine Learning Training",
                    lead_interest=True,
                    suggested_action="open_lead_form",
                    confidence=0.92,
                ),
                True,
                None,
            )
        return (
            AIResponseSchema(
                reply="We offer AI & Machine Learning Training covering Python, ML, and LLMs.",
                intent="course_enquiry",
                interested_service="AI & Machine Learning Training",
                lead_interest=True,
                suggested_action="suggest_service",
                confidence=0.95,
            ),
            True,
            None,
        )

    monkeypatch.setattr("app.routers.public.generate_chat_response", fake_generate)

    conv = client.post("/api/chat/conversations").json()

    r1 = client.post(
        "/api/chat/message",
        json={
            "conversation_id": conv["conversation_id"],
            "session_token": conv["session_token"],
            "message": "Tell me about AI and Machine Learning",
        },
    )
    assert r1.status_code == 200
    assert r1.json()["intent"] == "course_enquiry"
    assert r1.json()["ai_available"] is True

    r2 = client.post(
        "/api/chat/message",
        json={
            "conversation_id": conv["conversation_id"],
            "session_token": conv["session_token"],
            "message": "How long is it?",
        },
    )
    assert r2.status_code == 200
    assert r2.json()["suggested_action"] == "open_lead_form"


def test_chat_message_validation_and_unavailable_fallback(client, monkeypatch):
    conv = client.post("/api/chat/conversations").json()

    # Empty message rejected
    empty_resp = client.post(
        "/api/chat/message",
        json={
            "conversation_id": conv["conversation_id"],
            "session_token": conv["session_token"],
            "message": "   ",
        },
    )
    assert empty_resp.status_code == 422

    # Excessively long message rejected
    long_resp = client.post(
        "/api/chat/message",
        json={
            "conversation_id": conv["conversation_id"],
            "session_token": conv["session_token"],
            "message": "a" * 2005,
        },
    )
    assert long_resp.status_code == 422

    # Missing Gemini API key -> honest 503 error without saving fake assistant message
    monkeypatch.setenv("GEMINI_API_KEY", "")
    from app.config import get_settings

    get_settings.cache_clear()
    unavail = client.post(
        "/api/chat/message",
        json={
            "conversation_id": conv["conversation_id"],
            "session_token": conv["session_token"],
            "message": "What courses do you offer?",
        },
    )
    assert unavail.status_code == 503
    assert "not configured" in unavail.json()["detail"].lower()

    # Verify failed request did not append duplicate user or fake assistant messages
    hist = client.get(
        f"/api/chat/conversations/{conv['conversation_id']}/messages",
        headers={"X-Session-Token": conv["session_token"]},
    )
    assert hist.status_code == 200
    assert len(hist.json()["messages"]) == 1
    get_settings.cache_clear()


def test_parse_and_sanitize_gates_meaningless_input():
    from app.services.ai_service import _parse_and_sanitize

    parsed = _parse_and_sanitize(
        '{"reply":"Could you clarify what you need?","intent":"unknown",'
        '"interested_service":null,"lead_interest":true,'
        '"suggested_action":"open_lead_form","confidence":0.4}'
    )
    assert parsed.intent == "unknown"
    assert parsed.lead_interest is False
    assert parsed.suggested_action == "none"


def test_admin_ai_diagnostics_protected(client):
    assert client.get("/api/admin/ai/diagnostics").status_code == 401
    login_resp = client.post(
        "/api/auth/login",
        json={"email": "admin@test.nexaflow.ai", "password": "TestPassword123!"},
    )
    assert login_resp.status_code == 200
    token = login_resp.json()["access_token"]
    resp = client.get(
        "/api/admin/ai/diagnostics",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert resp.status_code == 200
    assert "api_key_configured" in resp.json()
    assert "configured_model" in resp.json()
