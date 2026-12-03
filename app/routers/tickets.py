
from fastapi import APIRouter, Depends, HTTPException, Query

from sqlalchemy.orm import Session

from app.database import get_db
from app import models, schemas
from app.schemas import TicketStatus, TicketPriority

from typing import Callable

from app.services.groq_service import analyze_ticket
import logging
from typing import Callable

logger = logging.getLogger(__name__)


router = APIRouter(
    prefix="/tickets",
    tags=["Tickets"]
)

def get_ai_analyzer():
    return analyze_ticket

# CREATE TICKET
@router.post("/", response_model=schemas.TicketResponse, status_code=201)
def create_ticket(
    ticket: schemas.TicketCreate,
    db: Session = Depends(get_db),
    analyzer: Callable = Depends(get_ai_analyzer)
):
    try:
        analysis = analyzer(ticket.description)

        ai_analysis_status = "completed"

    except Exception:
        logger.exception("AI ticket analysis failed")

        analysis = {
            "category": "unclassified",
            "priority": "normal",
            "sentiment": "neutral",
            "summary": "AI analysis is currently unavailable.",
            "suggested_response": (
                "Thank you for contacting support. "
                "Your complaint has been received and will be reviewed."
            )
        }

        ai_analysis_status = "failed"

    new_ticket = models.SupportTicket(
        customer_name=ticket.customer_name,
        customer_email=str(ticket.customer_email),
        subject=ticket.subject,
        description=ticket.description,
        category=analysis["category"],
        priority=analysis["priority"],
        sentiment=analysis["sentiment"],
        summary=analysis["summary"],
        suggested_response=analysis["suggested_response"],
        ai_analysis_status=ai_analysis_status
    )

    db.add(new_ticket)
    db.commit()
    db.refresh(new_ticket)

    return new_ticket

# GET ALL TICKETS


@router.get("/", response_model=list[schemas.TicketResponse])
def get_tickets(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=10, ge=1, le=100),
    status: TicketStatus | None = None,
    priority: TicketPriority | None = None,
    category: str | None = None,
    db: Session = Depends(get_db)
):
    query = db.query(models.SupportTicket)

    if status:
        query = query.filter(models.SupportTicket.status == status)

    if priority:
        query = query.filter(models.SupportTicket.priority == priority)

    if category:
        query = query.filter(models.SupportTicket.category == category)

    tickets = query.offset(skip).limit(limit).all()

    return tickets


# GET SINGLE TICKET
@router.get("/{ticket_id}", response_model=schemas.TicketResponse)
def get_ticket(ticket_id: int, db: Session = Depends(get_db)):
    ticket = db.query(models.SupportTicket).filter(
        models.SupportTicket.id == ticket_id
    ).first()

    if ticket is None:
        raise HTTPException(
            status_code=404,
            detail="Ticket not found"
        )

    return ticket


# UPDATE TICKET
@router.put("/{ticket_id}", response_model=schemas.TicketResponse)
def update_ticket(
    ticket_id: int,
    ticket_update: schemas.TicketUpdate,
    db: Session = Depends(get_db)
):
    ticket = db.query(models.SupportTicket).filter(
        models.SupportTicket.id == ticket_id
    ).first()

    if ticket is None:
        raise HTTPException(
            status_code=404,
            detail="Ticket not found"
        )

    update_data = ticket_update.model_dump(exclude_unset=True)

    for field, value in update_data.items():
        setattr(ticket, field, value)

    db.commit()
    db.refresh(ticket)

    return ticket


# DELETE TICKET
@router.delete("/{ticket_id}")
def delete_ticket(ticket_id: int, db: Session = Depends(get_db)):
    ticket = db.query(models.SupportTicket).filter(
        models.SupportTicket.id == ticket_id
    ).first()

    if ticket is None:
        raise HTTPException(
            status_code=404,
            detail="Ticket not found"
        )

    db.delete(ticket)
    db.commit()

    return {
        "message": "Ticket deleted successfully"
    }

@router.post("/{ticket_id}/analyze", response_model=schemas.TicketResponse)
def retry_ticket_analysis(
    ticket_id: int,
    db: Session = Depends(get_db),
    analyzer: Callable = Depends(get_ai_analyzer)
):
    ticket = db.query(models.SupportTicket).filter(
        models.SupportTicket.id == ticket_id
    ).first()

    if not ticket:
        raise HTTPException(
            status_code=404,
            detail="Ticket not found"
        )

    if ticket.ai_analysis_status == "completed":
        raise HTTPException(
            status_code=409,
            detail="This ticket has already been analysed"
        )

    try:
        analysis = analyzer(ticket.description)

    except Exception:
        logger.exception("AI ticket analysis retry failed")

        ticket.ai_analysis_status = "failed"

        db.commit()
        db.refresh(ticket)

        raise HTTPException(
            status_code=503,
            detail="AI analysis is temporarily unavailable. Please try again later."
        )

    ticket.category = analysis["category"]
    ticket.priority = analysis["priority"]
    ticket.sentiment = analysis["sentiment"]
    ticket.summary = analysis["summary"]
    ticket.suggested_response = analysis["suggested_response"]
    ticket.ai_analysis_status = "completed"

    db.commit()
    db.refresh(ticket)

    return ticket