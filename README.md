# KolDesk AI

**An AI-powered customer support ticket management system built with Python and FastAPI.**

KolDesk AI is a backend application designed to help support teams process customer complaints using Large Language Models (LLMs). It analyzes incoming support tickets, identifies their category, priority and sentiment, and generates summaries and suggested responses.

The project focuses on building reliable AI-powered backend systems with proper error handling, testing and API design.

## Features

- **Ticket Management:** Create, retrieve, update and delete customer support tickets.
- **AI-Powered Analysis:** Analyze customer complaints using an LLM.
- **Automatic Classification:** Categorize tickets into billing, technical, account, delivery and general.
- **Priority Detection:** Identify ticket urgency.
- **Sentiment Analysis:** Determine customer sentiment.
- **AI-Generated Summaries:** Generate concise summaries of customer complaints.
- **Suggested Responses:** Generate professional customer support responses.
- **Graceful Failure Handling:** Preserve tickets even when AI analysis fails.
- **Retry Mechanism:** Retry failed AI analysis requests.
- **Pagination and Filtering:** Retrieve tickets efficiently using query parameters.
- **Automated Testing:** Test API endpoints and failure scenarios using Pytest.

## Tech Stack

- Python
- FastAPI
- SQLAlchemy
- SQLite
- Pydantic
- Large Language Models (LLMs)
- Pytest

## Project Structure

```text
KolDesk-AI/
│
├── app/
│   ├── __init__.py
│   ├── main.py
│   ├── database.py
│   ├── models.py
│   ├── schemas.py
│   │
│   ├── routers/
│   │   ├── __init__.py
│   │   └── tickets.py
│   │
│   └── services/
│       ├── __init__.py
│       └── groq_service.py
│
├── tests/
│   ├── __init__.py
│   ├── conftest.py
│   └── test_tickets.py
│
├── .env.example
├── .gitignore
├── requirements.txt
└── README.md
```

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/kellishbond/KolDesk-AI.git
```

### 2. Navigate into the project

```bash
cd KolDesk-AI
```

### 3. Create a virtual environment

```bash
python -m venv venv
```

### 4. Activate the virtual environment

**Windows CMD:**

```cmd
venv\Scripts\activate
```

### 5. Install dependencies

```bash
python -m pip install -r requirements.txt
```

### 6. Configure environment variables

Create a `.env` file using `.env.example` as a reference.

Add your LLM provider credentials and model configuration according to the current service implementation.

Never commit your `.env` file or expose API credentials publicly.

### 7. Run the application

```bash
uvicorn app.main:app --reload
```

The application will be available at:

`http://127.0.0.1:8000`

### 8. Explore the API documentation

Visit:

`http://127.0.0.1:8000/docs`

## Running Tests

Run the automated test suite:

```bash
python -m pytest -v
```

The current test suite covers ticket management, validation, pagination, filtering, AI analysis failures and retry behavior.

## Project Goals

KolDesk AI is being developed as a practical exploration of:

- AI engineering and LLM integration
- Backend API development
- Reliable AI service integration
- Error handling and retry strategies
- Database design and management
- Automated testing
- Production-ready application architecture

## Development Status

**In active development.**

Upcoming improvements include:

- Stronger AI response validation and safety.
- Human escalation workflows.
- Authentication and authorization.
- PostgreSQL integration.
- Docker and cloud deployment.
- Advanced AI agent capabilities and MCP integration.

---

**Author:** Kolawole Ishola

**GitHub:** [@kellishbond](https://github.com/kellishbond)