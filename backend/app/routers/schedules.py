"""R-3 Examination Schedule Creation and R-14 Schedule Publication."""
from datetime import datetime, timedelta
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import models, schemas, auth, utils
from ..database import get_db

router = APIRouter(prefix="/schedules", tags=["Exam Schedules"])


def _overlaps(existing: models.ExamSchedule, exam_date, start_time, duration_minutes, eligible_batch) -> bool:
    if existing.exam_date != exam_date or existing.eligible_batch != eligible_batch:
        return False
    existing_start = datetime.combine(existing.exam_date, existing.start_time)
    existing_end = existing_start + timedelta(minutes=existing.duration_minutes)
    new_start = datetime.combine(exam_date, start_time)
    new_end = new_start + timedelta(minutes=duration_minutes)
    return new_start < existing_end and existing_start < new_end


@router.post("", response_model=schemas.ScheduleOut, status_code=201)
def create_schedule(
    payload: schemas.ScheduleCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_admin),
):
    same_day = db.query(models.ExamSchedule).filter(models.ExamSchedule.exam_date == payload.exam_date).all()
    for existing in same_day:
        if _overlaps(existing, payload.exam_date, payload.start_time, payload.duration_minutes, payload.eligible_batch):
            raise HTTPException(
                status_code=409,
                detail=f"Schedule conflict: batch '{payload.eligible_batch}' already has "
                       f"'{existing.subject_name}' overlapping this time slot.",
            )

    schedule = models.ExamSchedule(
        subject_name=payload.subject_name,
        subject_code=payload.subject_code,
        exam_date=payload.exam_date,
        start_time=payload.start_time,
        duration_minutes=payload.duration_minutes,
        exam_type=payload.exam_type,
        eligible_batch=payload.eligible_batch,
        status=models.ScheduleStatus.draft,
        created_by=current_user.id,
    )
    db.add(schedule)
    db.commit()
    db.refresh(schedule)
    return schedule


@router.get("", response_model=List[schemas.ScheduleOut])
def list_schedules(
    status_filter: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user),
):
    q = db.query(models.ExamSchedule)
    if current_user.role != "admin":
        # students and faculty only ever see published schedules
        q = q.filter(models.ExamSchedule.status == models.ScheduleStatus.published)
    elif status_filter:
        q = q.filter(models.ExamSchedule.status == status_filter)
    return q.order_by(models.ExamSchedule.exam_date).all()


@router.get("/{schedule_id}", response_model=schemas.ScheduleOut)
def get_schedule(schedule_id: str, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    schedule = db.query(models.ExamSchedule).filter(models.ExamSchedule.id == schedule_id).first()
    if not schedule:
        raise HTTPException(status_code=404, detail="Examination schedule not found.")
    if current_user.role != "admin" and schedule.status != models.ScheduleStatus.published:
        raise HTTPException(status_code=403, detail="This schedule has not been published yet.")
    return schedule


@router.patch("/{schedule_id}/publish", response_model=schemas.ScheduleOut)
def publish_schedule(
    schedule_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_admin),
):
    schedule = db.query(models.ExamSchedule).filter(models.ExamSchedule.id == schedule_id).first()
    if not schedule:
        raise HTTPException(status_code=404, detail="Examination schedule not found.")
    schedule.status = models.ScheduleStatus.published
    db.commit()
    db.refresh(schedule)

    # R-11: notify students in the eligible batch and any assigned invigilators
    students = (
        db.query(models.User)
        .filter(models.User.role == "student", models.User.department == schedule.eligible_batch)
        .all()
    )
    recipients = [s.id for s in students] + [inv.faculty_id for inv in schedule.invigilations]
    if recipients:
        utils.notify_many(
            db, recipients,
            f"Schedule published: {schedule.subject_name} ({schedule.subject_code}) on "
            f"{schedule.exam_date} at {schedule.start_time}.",
        )
    return schedule
