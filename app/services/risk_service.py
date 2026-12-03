
import re
import unicodedata


HIGH_RISK_KEYWORDS = [
    "fraud",
    "unauthorized",
    "hacked",
    "compromised",
    "stolen",
    "data breach",
    "security breach",
    "identity theft",
    "chargeback",
    "lawsuit",
    "legal action",
    "regulator",
    "harassment",
    "discrimination",
    "threat",
    "injury",
    "safety issue",
]

MEDIUM_RISK_KEYWORDS = [
    "refund",
    "charged twice",
    "duplicate charge",
    "payment dispute",
    "locked out",
    "cannot access my account",
]

# These phrases suggest the AI is claiming that an action
# has already happened or is promising an unverified outcome.
UNVERIFIED_ACTION_PHRASES = [
    # Escalation and forwarding
    "i've escalated",
    "i have escalated",
    "we've escalated",
    "we have escalated",
    "escalated to our",
    "forwarded your request",
    "i've forwarded",
    "i have forwarded",
    "we've forwarded",
    "we have forwarded",
    "sent this to our",
    "passed this to our",
    "assigned your case to",

    # Contacting or notifying teams
    "contacted our",
    "notified our",
    "informed our",
    "alerted our",

    # Completed actions
    "refund has been processed",
    "your refund has been issued",
    "we've refunded",
    "we have refunded",
    "your account has been updated",
    "your account has been secured",
    "we have resolved",
    "we've resolved",
    "the issue has been resolved",

    # Unverified promises
    "we'll make sure",
    "we will make sure",
    "will resolve the issue",
    "will refund",
    "will replace",
    "will investigate",
    "will provide an update",
]


def normalize_text(value: str | None) -> str:
    """Normalize text to handle curly quotes and Unicode variations."""
    if not value:
        return ""

    value = unicodedata.normalize("NFKC", value)

    value = (
        value.replace("’", "'")
        .replace("‘", "'")
        .replace("“", '"')
        .replace("”", '"')
    )

    return re.sub(r"\s+", " ", value).strip().lower()


def assess_ticket_risk(
    description: str,
    priority: str,
    sentiment: str,
    suggested_response: str | None,
    ai_analysis_status: str,
) -> dict:
    complaint = normalize_text(description)
    response = normalize_text(suggested_response)

    reasons = []

    if ai_analysis_status != "completed":
        reasons.append("AI analysis was unsuccessful.")

    if priority == "urgent":
        reasons.append("Ticket was classified as urgent.")
    elif priority == "high":
        reasons.append("Ticket was classified as high priority.")

    for keyword in HIGH_RISK_KEYWORDS:
        if keyword in complaint:
            reasons.append(
                f"Sensitive complaint detected: {keyword}."
            )
            break

    for keyword in MEDIUM_RISK_KEYWORDS:
        if keyword in complaint:
            reasons.append(
                f"Complaint requires additional attention: {keyword}."
            )
            break

    for phrase in UNVERIFIED_ACTION_PHRASES:
        if phrase in response:
            reasons.append(
                "Suggested response may claim or promise an unverified action."
            )
            break

    if reasons:
        high_risk = (
            ai_analysis_status != "completed"
            or priority == "urgent"
            or any(
                keyword in complaint
                for keyword in HIGH_RISK_KEYWORDS
            )
        )

        return {
            "risk_level": "high" if high_risk else "medium",
            "requires_human_review": True,
            "review_reason": " ".join(reasons),
        }

    return {
        "risk_level": "low",
        "requires_human_review": False,
        "review_reason": None,
    }
