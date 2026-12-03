
from datetime import datetime, timezone

from sqlalchemy import Column, DateTime, Integer, String, Text, Boolean

from app.database import Base


class SupportTicket(Base):
    __tablename__ = "support_tickets"

    id = Column(Integer, primary_key=True, index=True)

    customer_name = Column(String(100), nullable=False)
    customer_email = Column(String(255), nullable=False)

    subject = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)

    status = Column(String(30), default="open", nullable=False)
    priority = Column(String(20), default="normal", nullable=False)
    category = Column(String(50), default="unclassified", nullable=False)

    summary = Column(Text, nullable=True)
    suggested_response = Column(Text, nullable=True)
    sentiment = Column(String(20), default="neutral", nullable=False)

    ai_analysis_status = Column(
        String(20),
        default="pending",
        nullable=False
    )

    # AI risk assessment and human-review fields
    risk_level = Column(
        String(20),
        default="low",
        nullable=False
    )

    requires_human_review = Column(
        Boolean,
        default=False,
        nullable=False
    )

    review_reason = Column(Text, nullable=True)

    # Human review decision
    review_status = Column(
        String(20),
        default="pending",
        nullable=False
    )

    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )
