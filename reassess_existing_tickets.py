
from app.database import SessionLocal
from app import models
from app.services.risk_service import assess_ticket_risk


db = SessionLocal()

try:
    tickets = db.query(models.SupportTicket).all()

    updated_count = 0

    for ticket in tickets:
        risk = assess_ticket_risk(
            description=ticket.description,
            priority=ticket.priority,
            sentiment=ticket.sentiment,
            suggested_response=ticket.suggested_response,
            ai_analysis_status=ticket.ai_analysis_status
        )

        ticket.risk_level = risk["risk_level"]
        ticket.requires_human_review = risk["requires_human_review"]
        ticket.review_reason = risk["review_reason"]

        updated_count += 1

    db.commit()

    print(f"Reassessed {updated_count} tickets successfully.")

except Exception:
    db.rollback()
    raise

finally:
    db.close()
