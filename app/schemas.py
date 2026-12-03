
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr


TicketStatus = Literal[
    "open",
    "in_progress",
    "resolved",
    "closed"
]

TicketPriority = Literal[
    "low",
    "normal",
    "high",
    "urgent"
]

TicketCategory = Literal[
    "billing",
    "technical",
    "account",
    "delivery",
    "general"
]

TicketSentiment = Literal[
    "positive",
    "neutral",
    "negative"
]

TicketRiskLevel = Literal[
    "low",
    "medium",
    "high"
]

ReviewStatus = Literal[
    "pending",
    "approved",
    "rejected"
]


class TicketAnalysis(BaseModel):
    category: TicketCategory
    priority: TicketPriority
    sentiment: TicketSentiment
    summary: str
    suggested_response: str


class TicketCreate(BaseModel):
    customer_name: str
    customer_email: EmailStr
    subject: str
    description: str


class TicketUpdate(BaseModel):
    status: TicketStatus | None = None
    priority: TicketPriority | None = None
    category: str | None = None


class TicketResponse(BaseModel):
    id: int
    customer_name: str
    customer_email: EmailStr
    subject: str
    description: str

    status: str
    priority: str
    category: str

    created_at: datetime

    sentiment: str
    ai_analysis_status: str
    summary: str | None
    suggested_response: str | None

    risk_level: TicketRiskLevel
    requires_human_review: bool
    review_reason: str | None
    review_status: ReviewStatus

    model_config = ConfigDict(from_attributes=True)

class ReviewDecisionRequest(BaseModel):
    decision: Literal["approved", "rejected"]
    edited_response: str | None = None