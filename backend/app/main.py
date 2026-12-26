"""Examination Management System - FastAPI application entrypoint."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import models
from .database import engine
from .routers import (
    auth, users, schedules, halls, invigilations,
    registrations, admit_cards, results, notifications,
    reports, transcripts,
)

models.Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Examination Management System API",
    description="Backend API for the Examination Management System (EMS) — "
                "digitises scheduling, hall/invigilator allocation, student "
                "registration, admit cards, mark entry, result publication, "
                "notifications, reports, and transcripts.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # relax for local development; restrict in production
    allow_credentials=False,  # auth uses bearer tokens, not cookies
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(schedules.router)
app.include_router(halls.router)
app.include_router(invigilations.router)
app.include_router(registrations.router)
app.include_router(admit_cards.router)
app.include_router(results.router)
app.include_router(notifications.router)
app.include_router(reports.router)
app.include_router(transcripts.router)


@app.get("/", tags=["Health"])
def health_check():
    return {"status": "ok", "service": "Examination Management System API"}
