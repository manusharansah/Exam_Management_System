"""R-5 Invigilator Assignment."""
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import models, schemas, auth, utils
from ..database import get_db

router = APIRouter(tags=["Invigilations"])


@router.post("/schedules/{schedule_id}/invigilators", response_model=schemas.InvigilationOut, status_code=201)
def assign_invigilator(
    schedule_id: str,
    payload: schemas.InvigilationCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_admin),
):
    schedule = db.query(models.ExamSchedule).filter(models.ExamSchedule.id == schedule_id).first()
    if not schedule:
        raise HTTPException(status_code=404, detail="Examination schedule not found.")
    faculty = db.query(models.User).filter(models.User.id == payload.faculty_id, models.User.role == "faculty").first()
    if not faculty:
        raise HTTPException(status_code=404, detail="Faculty member not found.")

    existing = (
        db.query(models.Invigilation)
        .filter(models.Invigilation.schedule_id == schedule_id, models.Invigilation.faculty_id == payload.faculty_id)
        .first()
    )
    if existing:
        raise HTTPException(status_code=409, detail="This faculty member is already assigned to this exam.")

    # prevent double-assignment to overlapping sessions on the same date/time
    conflict = (
        db.query(models.Invigilation)
        .join(models.ExamSchedule, models.Invigilation.schedule_id == models.ExamSchedule.id)
        .filter(
            models.Invigilation.faculty_id == payload.faculty_id,
            models.ExamSchedule.exam_date == schedule.exam_date,
            models.ExamSchedule.start_time == schedule.start_time,
        )
        .first()
    )
    if conflict:
        raise HTTPException(status_code=409, detail="This faculty member is already invigilating another exam at that time.")

    invigilation = models.Invigilation(
        schedule_id=schedule_id, faculty_id=payload.faculty_id, hall_id=payload.hall_id, status="Assigned"
    )
    db.add(invigilation)
    db.commit()
    db.refresh(invigilation)

    utils.notify(
        db, faculty.id,
        f"You have been assigned as invigilator for {schedule.subject_name} on {schedule.exam_date} at {schedule.start_time}.",
    )
    return invigilation


@router.get("/schedules/{schedule_id}/invigilators", response_model=List[schemas.InvigilationOut])
def list_invigilators(schedule_id: str, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    return db.query(models.Invigilation).filter(models.Invigilation.schedule_id == schedule_id).all()


@router.get("/invigilations/me", response_model=List[schemas.InvigilationOut])
def my_invigilations(db: Session = Depends(get_db), current_user: models.User = Depends(auth.require_faculty)):
    return db.query(models.Invigilation).filter(models.Invigilation.faculty_id == current_user.id).all()
