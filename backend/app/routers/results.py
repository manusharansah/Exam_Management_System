"""R-8 Mark Entry and Validation, R-9 Result Publication, R-10 Grade Calculation."""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import models, schemas, auth, utils
from ..database import get_db

router = APIRouter(tags=["Results"])


# ---------- Grade scale configuration (admin) ----------

@router.post("/grade-scale", response_model=schemas.GradeScaleOut, status_code=201)
def create_grade_band(payload: schemas.GradeScaleCreate, db: Session = Depends(get_db), current_user: models.User = Depends(auth.require_admin)):
    band = models.GradeScale(**payload.model_dump())
    db.add(band)
    db.commit()
    db.refresh(band)
    return band


@router.get("/grade-scale", response_model=List[schemas.GradeScaleOut])
def list_grade_bands(db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    return db.query(models.GradeScale).order_by(models.GradeScale.min_percent.desc()).all()


# ---------- Mark entry (faculty) ----------

@router.post("/results", response_model=schemas.ResultOut, status_code=201)
def submit_marks(
    payload: schemas.ResultCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_admin_or_faculty),
):
    if payload.marks_obtained > payload.full_marks:
        raise HTTPException(status_code=400, detail="Marks obtained cannot exceed full marks.")

    schedule = db.query(models.ExamSchedule).filter(models.ExamSchedule.id == payload.schedule_id).first()
    if not schedule:
        raise HTTPException(status_code=404, detail="Examination schedule not found.")
    if current_user.role == "faculty" and not any(i.faculty_id == current_user.id for i in schedule.invigilations):
        raise HTTPException(status_code=403, detail="You are not assigned to this examination.")

    existing = (
        db.query(models.Result)
        .filter(models.Result.schedule_id == payload.schedule_id, models.Result.student_id == payload.student_id)
        .first()
    )
    grade, grade_point = utils.calculate_grade(db, payload.marks_obtained, payload.full_marks)

    if existing:
        if existing.is_published:
            raise HTTPException(status_code=400, detail="This result has already been published and is locked.")
        existing.marks_obtained = payload.marks_obtained
        existing.full_marks = payload.full_marks
        existing.pass_marks = payload.pass_marks
        existing.grade = grade
        existing.grade_point = grade_point
        existing.status = models.ResultStatus.pending
        existing.submitted_by = current_user.id
        db.commit()
        db.refresh(existing)
        return existing

    result = models.Result(
        schedule_id=payload.schedule_id,
        student_id=payload.student_id,
        marks_obtained=payload.marks_obtained,
        full_marks=payload.full_marks,
        pass_marks=payload.pass_marks,
        grade=grade,
        grade_point=grade_point,
        status=models.ResultStatus.pending,
        submitted_by=current_user.id,
    )
    db.add(result)
    db.commit()
    db.refresh(result)
    return result


@router.get("/results/pending", response_model=List[schemas.ResultOut])
def pending_results(
    schedule_id: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_admin),
):
    q = db.query(models.Result).filter(models.Result.status == models.ResultStatus.pending)
    if schedule_id:
        q = q.filter(models.Result.schedule_id == schedule_id)
    return q.all()


@router.get("/results/schedule/{schedule_id}", response_model=List[schemas.ResultOut])
def results_for_schedule(schedule_id: str, db: Session = Depends(get_db), current_user: models.User = Depends(auth.require_admin_or_faculty)):
    return db.query(models.Result).filter(models.Result.schedule_id == schedule_id).all()


@router.get("/results/me", response_model=List[schemas.ResultOut])
def my_results(db: Session = Depends(get_db), current_user: models.User = Depends(auth.require_student)):
    return (
        db.query(models.Result)
        .filter(models.Result.student_id == current_user.id, models.Result.is_published == True)  # noqa: E712
        .all()
    )


# ---------- Result review & publication (admin) ----------

@router.patch("/results/{result_id}/approve", response_model=schemas.ResultOut)
def approve_result(result_id: str, db: Session = Depends(get_db), current_user: models.User = Depends(auth.require_admin)):
    result = db.query(models.Result).filter(models.Result.id == result_id).first()
    if not result:
        raise HTTPException(status_code=404, detail="Result not found.")
    result.status = models.ResultStatus.approved
    result.approved_by = current_user.id
    db.commit()
    db.refresh(result)
    return result


@router.patch("/schedules/{schedule_id}/publish-results")
def publish_results(schedule_id: str, db: Session = Depends(get_db), current_user: models.User = Depends(auth.require_admin)):
    schedule = db.query(models.ExamSchedule).filter(models.ExamSchedule.id == schedule_id).first()
    if not schedule:
        raise HTTPException(status_code=404, detail="Examination schedule not found.")

    # C-1: a grading policy must be configured before results can be published
    if db.query(models.GradeScale).count() == 0:
        raise HTTPException(status_code=400, detail="No grading policy configured. Set up the grade scale before publishing results.")

    results = (
        db.query(models.Result)
        .filter(models.Result.schedule_id == schedule_id, models.Result.status != models.ResultStatus.published)
        .all()
    )
    if not results:
        raise HTTPException(status_code=400, detail="There are no approved results to publish for this schedule.")

    recipients = []
    for r in results:
        r.status = models.ResultStatus.published
        r.is_published = True
        recipients.append(r.student_id)
    db.commit()

    if recipients:
        utils.notify_many(
            db, recipients,
            f"Results for {schedule.subject_name} ({schedule.subject_code}) have been published.",
        )
    return {"published": len(results)}
