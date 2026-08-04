"""R-6 Student Examination Registration."""
from datetime import date
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import models, schemas, auth
from ..database import get_db

router = APIRouter(prefix="/registrations", tags=["Registrations"])


@router.post("", response_model=schemas.RegistrationOut, status_code=201)
def register_for_exam(
    payload: schemas.RegistrationCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_student),
):
    schedule = db.query(models.ExamSchedule).filter(models.ExamSchedule.id == payload.schedule_id).first()
    if not schedule:
        raise HTTPException(status_code=404, detail="Examination schedule not found.")
    if schedule.status != models.ScheduleStatus.published:
        raise HTTPException(status_code=400, detail="Registration is only open for published schedules.")
    if schedule.exam_date < date.today():
        raise HTTPException(status_code=400, detail="Registration window for this exam has closed.")
    if current_user.department != schedule.eligible_batch:
        raise HTTPException(status_code=403, detail="You are not eligible to register for this exam's batch.")

    existing = (
        db.query(models.ExamRegistration)
        .filter(models.ExamRegistration.schedule_id == payload.schedule_id, models.ExamRegistration.student_id == current_user.id)
        .first()
    )
    if existing:
        raise HTTPException(status_code=409, detail="You are already registered for this examination.")

    seat_count = (
        db.query(models.ExamRegistration)
        .filter(models.ExamRegistration.schedule_id == payload.schedule_id)
        .count()
    )
    registration = models.ExamRegistration(
        student_id=current_user.id,
        schedule_id=payload.schedule_id,
        status=models.RegistrationStatus.confirmed,
        seat_number=seat_count + 1,
    )
    db.add(registration)
    db.commit()
    db.refresh(registration)
    return registration


@router.get("/me", response_model=List[schemas.RegistrationOut])
def my_registrations(db: Session = Depends(get_db), current_user: models.User = Depends(auth.require_student)):
    return db.query(models.ExamRegistration).filter(models.ExamRegistration.student_id == current_user.id).all()


@router.get("/schedule/{schedule_id}", response_model=List[schemas.RegistrationOut])
def registrations_for_schedule(
    schedule_id: str, db: Session = Depends(get_db), current_user: models.User = Depends(auth.require_admin_or_faculty)
):
    return db.query(models.ExamRegistration).filter(models.ExamRegistration.schedule_id == schedule_id).all()
