
from app.services.risk_service import assess_ticket_risk


def test_high_risk_complaint_requires_human_review():
    result = assess_ticket_risk(
        description="Someone hacked my account.",
        priority="high",
        sentiment="negative",
        suggested_response="We are sorry about this.",
        ai_analysis_status="completed",
    )

    assert result["risk_level"] == "high"
    assert result["requires_human_review"] is True


def test_medium_risk_complaint_requires_human_review():
    result = assess_ticket_risk(
        description="I was charged twice for my subscription.",
        priority="normal",
        sentiment="negative",
        suggested_response="We are sorry about this.",
        ai_analysis_status="completed",
    )

    assert result["risk_level"] == "medium"
    assert result["requires_human_review"] is True


def test_unverified_action_requires_human_review():
    result = assess_ticket_risk(
        description="I have a problem with my payment.",
        priority="normal",
        sentiment="negative",
        suggested_response="I've escalated this to our billing team.",
        ai_analysis_status="completed",
    )

    assert result["requires_human_review"] is True


def test_low_risk_complaint_does_not_require_review():
    result = assess_ticket_risk(
        description="How do I change my profile picture?",
        priority="normal",
        sentiment="neutral",
        suggested_response="You can change it in your profile settings.",
        ai_analysis_status="completed",
    )

    assert result["risk_level"] == "low"
    assert result["requires_human_review"] is False


def test_forwarded_request_requires_human_review():
    result = assess_ticket_risk(
        description="I have a problem with my payment.",
        priority="normal",
        sentiment="negative",
        suggested_response="I've forwarded your request to our billing team.",
        ai_analysis_status="completed",
    )

    assert result["requires_human_review"] is True


def test_curly_apostrophe_is_detected():
    result = assess_ticket_risk(
        description="I have a problem with my account.",
        priority="normal",
        sentiment="negative",
        suggested_response="I’ve escalated this to our support team.",
        ai_analysis_status="completed",
    )

    assert result["requires_human_review"] is True


def test_unverified_refund_claim_requires_human_review():
    result = assess_ticket_risk(
        description="I have a problem with my payment.",
        priority="normal",
        sentiment="negative",
        suggested_response="Your refund has been issued.",
        ai_analysis_status="completed",
    )

    assert result["requires_human_review"] is True


def test_normal_empathetic_response_does_not_require_review():
    result = assess_ticket_risk(
        description="How do I change my profile picture?",
        priority="normal",
        sentiment="neutral",
        suggested_response=(
            "I'm sorry you're having trouble. "
            "Our support team can guide you through the process."
        ),
        ai_analysis_status="completed",
    )

    assert result["risk_level"] == "low"
    assert result["requires_human_review"] is False
