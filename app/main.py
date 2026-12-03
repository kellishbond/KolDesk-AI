import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import inspect

from app.database import Base, engine
from app import models
from app.routers import tickets


Base.metadata.create_all(bind=engine)


app = FastAPI(
    title="KolDesk AI",
    description="Intelligent Customer Support Automation System",
    version="0.3.0"
)


# Local frontend origins.
allowed_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

# Add the deployed frontend URL from the environment.
frontend_url = os.getenv("FRONTEND_URL", "").strip()

if frontend_url:
    for origin in frontend_url.split(","):
        origin = origin.strip().rstrip("/")

        if origin and origin not in allowed_origins:
            allowed_origins.append(origin)


app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(tickets.router)


@app.get("/")
def home():
    return {
        "message": "Welcome to KolDesk AI",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "service": "KolDesk AI"
    }


@app.get("/health/database")
def database_health_check():
    inspector = inspect(engine)

    return {
        "database": "connected",
        "support_tickets_table": inspector.has_table("support_tickets")
    }