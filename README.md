# KolDesk AI

**An AI-powered customer support ticket management system with human-in-the-loop review.**

KolDesk AI is a full-stack application that helps support teams analyse and manage customer complaints using Large Language Models (LLMs).

It processes incoming support tickets, identifies their category, priority and sentiment, generates concise summaries and suggests customer responses. A risk assessment layer identifies potentially sensitive or high-risk tickets and flags them for human review.

The application combines an AI-powered backend with a React dashboard, allowing users to manage tickets, inspect AI-generated recommendations and make human review decisions.

## Features

### AI-powered ticket analysis
- Analyse customer complaints using an LLM.
- Automatically classify tickets into categories such as billing, technical, account, delivery and general.
- Detect ticket priority and customer sentiment.
- Generate concise complaint summaries.
- Suggest professional customer support responses.
- Validate structured AI responses.
- Handle AI service failures without losing submitted tickets.
- Retry failed AI analysis.

### Risk assessment and human review
- Evaluate tickets using rule-based risk detection.
- Identify potentially sensitive complaints and questionable suggested responses.
- Flag tickets that require human attention.
- Provide a dedicated review queue.
- Allow reviewers to approve or reject AI-generated responses.
- Allow reviewers to edit suggested responses before approval.
- Track review decisions and statuses.

### Ticket management
- Create, retrieve, update and delete tickets.
- Search and filter tickets.
- Support pagination.
- Track ticket status, priority, category and AI analysis status.

### Dashboard
- React-based customer support dashboard.
- View ticket statistics and recent activity.
- Inspect individual ticket details.
- Review AI-generated summaries and suggested responses.
- Manage the human review queue.

## Tech Stack

**Backend**
- Python
- FastAPI
- SQLAlchemy
- Pydantic
- SQLite
- Pytest

**AI Integration**
- Large Language Model API
- Structured prompting and JSON responses
- AI response validation
- Rule-based risk assessment

**Frontend**
- React
- TypeScript
- Vite
- Tailwind CSS
- Lucide React

**Development Tools**
- Git and GitHub
- Postman
- Uvicorn

## Architecture Overview

KolDesk AI follows a service-oriented backend structure, separating API routes, database operations, AI integration and risk assessment.

The general workflow is:

1. A user submits a customer complaint through the application.
2. The FastAPI backend validates and stores the ticket.
3. The AI service analyses the complaint and generates structured results.
4. The risk assessment service evaluates the ticket and suggested response.
5. Tickets requiring additional attention enter the human review queue.
6. A reviewer can inspect, edit, approve or reject the suggested response.
7. The dashboard displays the ticket information and review status.

## Project Structure

```text
KolDesk-AI/
│
├── app/
│   ├── main.py
│   ├── database.py
│   ├── models.py
│   ├── schemas.py
│   │
│   ├── routers/
│   │   └── tickets.py
│   │
│   └── services/
│       ├── llm_service.py
│       └── risk_service.py
│
├── tests/
│   ├── conftest.py
│   ├── test_tickets.py
│   └── test_risk_service.py
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── vite.config.ts
│
├── .env.example
├── .gitignore
├── requirements.txt
└── README.md
```

## Getting Started

### Prerequisites

Make sure you have installed:

- Python 3.11 or later
- Node.js and npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/kellishbond/KolDesk-AI.git
```

### 2. Navigate into the project

```bash
cd frontend
```

### 3. Set up the backend

Create a virtual environment:

```cmd
python -m venv venv
```

Activate it using Windows CMD:

```cmd
venv\Scripts\activate
```

Install the Python dependencies:

```cmd
python -m pip install -r requirements.txt
```

### 4. Configure environment variables

Create a `.env` file in the project root using `.env.example` as a reference.

Configure the required LLM credentials and model:

```env
LLM_API_KEY=your_api_key
LLM_MODEL=your_model_name
```

Use valid credentials for the configured LLM integration.

**Important:** Never commit your `.env` file or expose API credentials publicly.

### 5. Start the backend

From the project root, run:

```cmd
uvicorn app.main:app --reload
```

The backend will be available at:

`http://127.0.0.1:8000`

API documentation:

`http://127.0.0.1:8000/docs`

### 6. Set up the frontend

Open a second terminal and navigate to the frontend directory:

```cmd
cd \frontend
```

Install dependencies:

```cmd
npm install
```

Start the development server:

```cmd
npm run dev
```

The frontend will be available at:

`http://localhost:5173`

Keep both development servers running while using the application locally.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Root endpoint |
| GET | `/health` | Application health check |
| GET | `/health/database` | Database health check |
| POST | `/tickets/` | Create and analyse a ticket |
| GET | `/tickets/` | Retrieve tickets |
| GET | `/tickets/review-queue` | Retrieve tickets awaiting review |
| GET | `/tickets/{ticket_id}` | Retrieve a specific ticket |
| PUT | `/tickets/{ticket_id}` | Update a ticket |
| POST | `/tickets/{ticket_id}/review` | Approve or reject a ticket's suggested response |
| POST | `/tickets/{ticket_id}/analyze` | Retry failed AI analysis |
| DELETE | `/tickets/{ticket_id}` | Delete a ticket |

The ticket listing endpoint supports pagination and filtering by status, priority, category and human-review requirement.

## Running Tests

Run the backend test suite from the project root:

```cmd
python -m pytest -v
```

The tests cover:

- Ticket creation and management.
- API validation and error handling.
- Pagination and filtering.
- AI analysis and failure handling.
- Retry behaviour.
- Risk assessment.
- Human review decisions.

## Important Design Decisions

**Graceful AI failure handling**

A ticket can still be stored when the AI service is unavailable. This prevents an external AI service failure from automatically causing ticket submission to fail.

**Human-in-the-loop review**

AI-generated responses are recommendations, not automatically authorised customer communications. Tickets flagged for review require a human decision.

**Risk assessment**

The current risk assessment uses deterministic keyword and rule-based checks. It is an additional safety layer, not a comprehensive fraud, security or semantic risk detection system.

**Separation of concerns**

API routes, AI integration, risk assessment and frontend presentation are separated to improve maintainability and make the application easier to extend.

## Current Limitations

- The application is currently a local development project and has not yet been deployed.
- Customer responses are not automatically emailed or sent to customers.
- Approving a suggested response records a human decision; it does not execute the suggested action.
- The risk assessment system uses rule-based checks and may produce false positives or miss certain risks.
- SQLite is currently used for local database storage.
- Authentication and role-based access control have not yet been implemented.

## Future Improvements

- Deploy the frontend and backend.
- Introduce persistent production database storage.
- Implement authentication and role-based access control.
- Improve risk detection and evaluation.
- Add audit logs for human review decisions.
- Introduce monitoring and application-level observability.

## Author

**Kolawole Ishola**

- GitHub: [@kellishbond](https://github.com/kellishbond)
