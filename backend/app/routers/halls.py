"""R-4 Hall Allocation."""
from typing import List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import models, schemas, auth
from ..database import get_db

router = APIRouter(tags=["Exam Halls"])


@router.post("/halls", response_model=schemas.HallOut, status_code=201)
def create_hall(payload: schemas.HallCreate, db: Session = Depends(get_db), current_user: models.User = Depends(auth.require_admin)):
    hall = models.ExamHall(name=payload.name, location=payload.location, capacity=payload.capacity)
    db.add(hall)
    db.commit()
    db.refresh(hall)
    return hall


@router.get("/halls", response_model=List[schemas.HallOut])
def list_halls(db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    return db.query(models.ExamHall).order_by(models.ExamHall.name).all()


@router.post("/schedules/{schedule_id}/halls", response_model=schemas.HallAllocationOut, status_code=201)
def allocate_hall(
    schedule_id: str,
    payload: schemas.HallAllocationCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_admin),
):
    schedule = db.query(models.ExamSchedule).filter(models.ExamSchedule.id == schedule_id).first()
    if not schedule:
        raise HTTPException(status_code=404, detail="Examination schedule not found.")
    hall = db.query(models.ExamHall).filter(models.ExamHall.id == payload.hall_id).first()
    if not hall:
        raise HTTPException(status_code=404, detail="Examination hall not found.")

    # check the hall isn't already booked for an overlapping schedule on the same date
    conflict = (
        db.query(models.HallAllocation)
        .join(models.ExamSchedule)
        .filter(
            models.HallAllocation.hall_id == payload.hall_id,
            models.ExamSchedule.exam_date == schedule.exam_date,
            models.ExamSchedule.id != schedule_id,
        )
        .first()
    )
    if conflict:
        raise HTTPException(status_code=409, detail=f"Hall '{hall.name}' is already booked on {schedule.exam_date}.")

    if payload.seats_reserved > hall.capacity:
        raise HTTPException(
            status_code=409,
            detail=f"Hall '{hall.name}' has a capacity of {hall.capacity}, which is under the "
                   f"{payload.seats_reserved} seats requested.",
        )

    allocation = models.HallAllocation(schedule_id=schedule_id, hall_id=payload.hall_id, seats_reserved=payload.seats_reserved)
    db.add(allocation)
    db.commit()
    db.refresh(allocation)
    return allocation


@router.get("/schedules/{schedule_id}/halls", response_model=List[schemas.HallAllocationOut])
def list_hall_allocations(schedule_id: str, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    return db.query(models.HallAllocation).filter(models.HallAllocation.schedule_id == schedule_id).all()
