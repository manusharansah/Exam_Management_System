"""Shared helper functions used across routers."""
from typing import Optional
from sqlalchemy.orm import Session

from . import models


def notify(db: Session, recipient_id: str, message: str) -> models.Notification:
    """Create an in-app notification record (R-11). Email dispatch is stubbed
    out here (would call an SMTP/email provider in production)."""
    note = models.Notification(recipient_id=recipient_id, message=message)
    db.add(note)
    db.commit()
    db.refresh(note)
    return note


def notify_many(db: Session, recipient_ids, message: str):
    for rid in recipient_ids:
        note = models.Notification(recipient_id=rid, message=message)
        db.add(note)
    db.commit()


def calculate_grade(db: Session, marks_obtained: float, full_marks: float):
    """Maps a percentage score to a grade/grade-point using the configured
    GradeScale (R-10). Returns (grade, grade_point) or (None, None) if no
    grading policy has been configured (C-1)."""
    percentage = (marks_obtained / full_marks) * 100 if full_marks else 0
    scale = (
        db.query(models.GradeScale)
        .filter(models.GradeScale.min_percent <= percentage, models.GradeScale.max_percent >= percentage)
        .first()
    )
    if not scale:
        return None, None
    return scale.grade, scale.grade_point
