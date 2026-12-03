import pytest

from urllib import response

from app.main import app
from app.routers.tickets import get_ai_analyzer
from pydantic import ValidationError
from app.schemas import TicketAnalysis

def test_create_ticket(client):
    response = client.post(
        "/tickets",
        json={
            "customer_name": "John Doe",
            "customer_email": "john@example.com",
            "subject": "Account problem",
            "description": "I cannot access my account."
        }
    )

    assert response.status_code == 201

    data = response.json()

    assert data["customer_name"] == "John Doe"
    assert data["status"] == "open"
    assert data["priority"] == "normal"
    assert data["category"] == "general"
    assert data["id"] is not None
    
    assert data["ai_analysis_status"] == "completed"
    assert data["category"] == "general"
    assert data["priority"] == "normal"
    assert data["sentiment"] == "neutral"
    assert data["summary"] == "Test ticket summary"

def test_get_all_tickets(client):
    client.post(
        "/tickets",
        json={
            "customer_name": "John Doe",
            "customer_email": "john@example.com",
            "subject": "Payment issue",
            "description": "My payment failed."
        }
    )

    response = client.get("/tickets")

    assert response.status_code == 200
    assert len(response.json()) == 1

def test_get_single_ticket(client):
    create_response = client.post(
        "/tickets",
        json={
            "customer_name": "Jane Doe",
            "customer_email": "jane@example.com",
            "subject": "Login issue",
            "description": "I cannot log in."
        }
    )

    ticket_id = create_response.json()["id"]

    response = client.get(f"/tickets/{ticket_id}")

    assert response.status_code == 200
    assert response.json()["id"] == ticket_id

def test_update_ticket(client):
    create_response = client.post(
        "/tickets",
        json={
            "customer_name": "John Doe",
            "customer_email": "john@example.com",
            "subject": "Account issue",
            "description": "My account is locked."
        }
    )

    ticket_id = create_response.json()["id"]

    response = client.put(
        f"/tickets/{ticket_id}",
        json={
            "priority": "high"
        }
    )

    assert response.status_code == 200
    assert response.json()["priority"] == "high"

def test_delete_ticket(client):
    create_response = client.post(
        "/tickets",
        json={
            "customer_name": "John Doe",
            "customer_email": "john@example.com",
            "subject": "Test ticket",
            "description": "Testing ticket deletion."
        }
    )

    ticket_id = create_response.json()["id"]

    response = client.delete(f"/tickets/{ticket_id}")

    assert response.status_code == 200
    assert response.json()["message"] == "Ticket deleted successfully"

    get_response = client.get(f"/tickets/{ticket_id}")

    assert get_response.status_code == 404

def test_ticket_not_found(client):
    response = client.get("/tickets/999")

    assert response.status_code == 404

def test_invalid_email(client):
    response = client.post(
        "/tickets",
        json={
            "customer_name": "John Doe",
            "customer_email": "not-an-email",
            "subject": "Account problem",
            "description": "I cannot access my account."
        }
    )

    assert response.status_code == 422
    
    
    
def test_ticket_pagination(client):
    for number in range(3):
        client.post(
            "/tickets/",
            json={
                "customer_name": f"Customer {number}",
                "customer_email": f"customer{number}@example.com",
                "subject": f"Issue {number}",
                "description": f"Description {number}"
            }
        )

    response = client.get("/tickets/?skip=0&limit=2")

    assert response.status_code == 200
    assert len(response.json()) == 2


def test_filter_tickets_by_status(client):
    create_response = client.post(
        "/tickets/",
        json={
            "customer_name": "John Doe",
            "customer_email": "john@example.com",
            "subject": "Account issue",
            "description": "I need help."
        }
    )

    ticket_id = create_response.json()["id"]

    client.put(
        f"/tickets/{ticket_id}",
        json={"status": "resolved"}
    )

    response = client.get("/tickets/?status=open")

    assert response.status_code == 200
    assert all(ticket["status"] == "open" for ticket in response.json())


def test_invalid_status_filter(client):
    response = client.get("/tickets/?status=banana")

    assert response.status_code == 422


def test_invalid_priority_update(client):
    create_response = client.post(
        "/tickets/",
        json={
            "customer_name": "Jane Doe",
            "customer_email": "jane@example.com",
            "subject": "Payment issue",
            "description": "My payment failed."
        }
    )

    ticket_id = create_response.json()["id"]

    response = client.put(
        f"/tickets/{ticket_id}",
        json={"priority": "banana"}
    )

    assert response.status_code == 422
def test_ticket_saved_when_ai_analysis_fails(client):

    def failing_analyzer(description):
        raise RuntimeError("Groq API is unavailable")

    app.dependency_overrides[get_ai_analyzer] = lambda: failing_analyzer

    response = client.post(
        "/tickets/",
        json={
            "customer_name": "Jane Doe",
            "customer_email": "jane@example.com",
            "subject": "Cannot access my account",
            "description": "I cannot log into my account."
        }
    )

    assert response.status_code == 201

    data = response.json()

    assert data["ai_analysis_status"] == "failed"
    assert data["category"] == "unclassified"
    assert data["priority"] == "normal"
    assert data["sentiment"] == "neutral"

    # Confirm the ticket was actually saved in the database.
    saved_ticket = client.get(f"/tickets/{data['id']}")

    assert saved_ticket.status_code == 200
    assert saved_ticket.json()["id"] == data["id"]
    

def test_retry_failed_ticket_analysis(client):
    call_count = 0

    def recovering_analyzer(description):
        nonlocal call_count
        call_count += 1

        if call_count == 1:
            raise RuntimeError("Groq API is unavailable")

        return {
            "category": "account",
            "priority": "high",
            "sentiment": "negative",
            "summary": "Customer cannot access their account.",
            "suggested_response": "We are sorry about the login issue. Our team will investigate."
        }

    app.dependency_overrides[get_ai_analyzer] = lambda: recovering_analyzer

    # First attempt: AI fails, but ticket should be saved.
    create_response = client.post(
        "/tickets/",
        json={
            "customer_name": "Jane Doe",
            "customer_email": "jane@example.com",
            "subject": "Account login problem",
            "description": "I cannot log into my account."
        }
    )

    assert create_response.status_code == 201

    ticket = create_response.json()

    assert ticket["ai_analysis_status"] == "failed"

    # Second attempt: AI succeeds.
    retry_response = client.post(
        f"/tickets/{ticket['id']}/analyze"
    )

    assert retry_response.status_code == 200

    updated_ticket = retry_response.json()

    assert updated_ticket["ai_analysis_status"] == "completed"
    assert updated_ticket["category"] == "account"
    assert updated_ticket["priority"] == "high"
    assert updated_ticket["sentiment"] == "negative"
    assert updated_ticket["summary"] == "Customer cannot access their account."

    # Confirm we updated the existing ticket, not created another one.
    assert updated_ticket["id"] == ticket["id"]

    assert call_count == 2
    
    
def test_retry_nonexistent_ticket(client):
    response = client.post("/tickets/9999/analyze")

    assert response.status_code == 404
    assert response.json()["detail"] == "Ticket not found"


def test_retry_completed_ticket(client):
    create_response = client.post(
        "/tickets/",
        json={
            "customer_name": "John Doe",
            "customer_email": "john@example.com",
            "subject": "Payment question",
            "description": "I have a question about my payment."
        }
    )

    assert create_response.status_code == 201

    ticket_id = create_response.json()["id"]

    assert create_response.json()["ai_analysis_status"] == "completed"

    response = client.post(
        f"/tickets/{ticket_id}/analyze"
    )

    assert response.status_code == 409
    assert response.json()["detail"] == "This ticket has already been analysed"
    
def test_retry_fails_again(client):
    def failing_analyzer(description):
        raise Exception("Groq API unavailable")

    app.dependency_overrides[get_ai_analyzer] = lambda: failing_analyzer

    create_response = client.post(
        "/tickets/",
        json={
            "customer_name": "John Doe",
            "customer_email": "john@example.com",
            "subject": "Payment problem",
            "description": "I was charged twice."
        }
    )

    assert create_response.status_code == 201

    ticket_id = create_response.json()["id"]

    assert create_response.json()["ai_analysis_status"] == "failed"

    retry_response = client.post(
        f"/tickets/{ticket_id}/analyze"
    )

    assert retry_response.status_code == 503

    assert retry_response.json()["detail"] == (
        "AI analysis is temporarily unavailable. Please try again later."
    )

    ticket_response = client.get(f"/tickets/{ticket_id}")

    assert ticket_response.status_code == 200
    assert ticket_response.json()["ai_analysis_status"] == "failed"

def test_ticket_analysis_rejects_invalid_priority():
    with pytest.raises(ValidationError):
        TicketAnalysis.model_validate({
            "category": "billing",
            "priority": "super_urgent",
            "sentiment": "negative",
            "summary": "Test summary",
            "suggested_response": "Test response"
        })


def test_ticket_analysis_rejects_missing_field():
    with pytest.raises(ValidationError):
        TicketAnalysis.model_validate({
            "category": "billing",
            "priority": "high",
            "sentiment": "negative",
            "summary": "Test summary"
        })