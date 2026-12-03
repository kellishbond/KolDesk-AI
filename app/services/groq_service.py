
import json
import os

from dotenv import load_dotenv
from groq import Groq


load_dotenv()

api_key = os.getenv("GROQ_API_KEY")
model = os.getenv("GROQ_MODEL", "openai/gpt-oss-20b")

if not api_key:
    raise RuntimeError("GROQ_API_KEY is missing from environment variables")

client = Groq(
    api_key=api_key,
    timeout=30.0,
    max_retries=1
)


def analyze_ticket(description: str) -> dict:
    response = client.chat.completions.create(
        model=model,
        messages=[
            {
                "role": "system",
                "content": """
                You are an AI customer support ticket analyst.

                Analyze the customer's complaint and return JSON only.

                Use these categories:
                billing, technical, account, delivery, general.

                Use these priorities:
                low, normal, high, urgent.

                Use these sentiments:
                positive, neutral, negative.

                Return exactly these fields:
                category, priority, sentiment, summary, suggested_response.

                The suggested response must be professional,
                empathetic and must not claim that an action
                has been completed when it has not.
                """
            },
            {
                "role": "user",
                "content": description
            }
        ],
        response_format={"type": "json_object"},
        include_reasoning=False
    )

    result = response.choices[0].message.content

    return json.loads(result)
