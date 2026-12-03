import logging
from typing import Callable

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app import models, schemas
from app.database import get_db
from app.schemas import TicketStatus, TicketPriority
from app.services.llm_service import analyze_ticket
from app.services.risk_service import assess_ticket_risk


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

    risk = assess_ticket_risk(
        description=ticket.description,
        priority=analysis["priority"],
        sentiment=analysis["sentiment"],
        suggested_response=analysis["suggested_response"],
        ai_analysis_status=ai_analysis_status
    )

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
        ai_analysis_status=ai_analysis_status,
        risk_level=risk["risk_level"],
        requires_human_review=risk["requires_human_review"],
        review_reason=risk["review_reason"]
    )

    db.add(new_ticket)
    db.commit()
    db.refresh(new_ticket)

    return new_ticket


# GET ALL TICKETS + FILTERS
@router.get("/", response_model=list[schemas.TicketResponse])
def get_tickets(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=10, ge=1, le=100),
    status: TicketStatus | None = None,
    priority: TicketPriority | None = None,
    category: str | None = None,
    requires_human_review: bool | None = None,
    db: Session = Depends(get_db)
):
    query = db.query(models.SupportTicket)

    if status:
        query = query.filter(models.SupportTicket.status == status)

    if priority:
        query = query.filter(models.SupportTicket.priority == priority)

    if category:
        query = query.filter(models.SupportTicket.category == category)

    if requires_human_review is not None:
        query = query.filter(
            models.SupportTicket.requires_human_review
            == requires_human_review
        )

    return query.offset(skip).limit(limit).all()

# GET PENDING HUMAN REVIEW QUEUE
@router.get(
    "/review-queue",
    response_model=list[schemas.TicketResponse]
)
def get_review_queue(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=10, ge=1, le=100),
    db: Session = Depends(get_db)
):
    return (
        db.query(models.SupportTicket)
        .filter(
            models.SupportTicket.requires_human_review == True,
            models.SupportTicket.review_status == "pending"
        )
        .order_by(models.SupportTicket.created_at.asc())
        .offset(skip)
        .limit(limit)
        .all()
    )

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


# REVIEW AI SUGGESTION
@router.post(
    "/{ticket_id}/review",
    response_model=schemas.TicketResponse
)
def review_ticket(
    ticket_id: int,
    review: schemas.ReviewDecisionRequest,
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

    if not ticket.requires_human_review:
        raise HTTPException(
            status_code=400,
            detail="This ticket does not require human review"
        )

    if ticket.review_status != "pending":
        raise HTTPException(
            status_code=409,
            detail="This ticket has already been reviewed"
        )

    if review.decision == "approved":
        if ticket.ai_analysis_status != "completed":
            raise HTTPException(
                status_code=400,
                detail="Cannot approve a response when AI analysis has not completed"
            )

        if review.edited_response is not None:
            if not review.edited_response.strip():
                raise HTTPException(
                    status_code=422,
                    detail="Edited response cannot be empty"
                )

            ticket.suggested_response = review.edited_response.strip()

    ticket.review_status = review.decision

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


# RETRY AI ANALYSIS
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

    risk = assess_ticket_risk(
        description=ticket.description,
        priority=analysis["priority"],
        sentiment=analysis["sentiment"],
        suggested_response=analysis["suggested_response"],
        ai_analysis_status="completed"
    )

    ticket.category = analysis["category"]
    ticket.priority = analysis["priority"]
    ticket.sentiment = analysis["sentiment"]
    ticket.summary = analysis["summary"]
    ticket.suggested_response = analysis["suggested_response"]
    ticket.ai_analysis_status = "completed"

    ticket.risk_level = risk["risk_level"]
    ticket.requires_human_review = risk["requires_human_review"]
    ticket.review_reason = risk["review_reason"]
    ticket.review_status = "pending"

    db.commit()
    db.refresh(ticket)

    return ticket