"""R-12 Performance Report Generation."""
import csv
import io
from typing import Optional
from collections import Counter
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from .. import models, schemas, auth
from ..database import get_db

router = APIRouter(prefix="/reports", tags=["Reports"])


def _gather_results(db: Session, scope: str, schedule_id: Optional[str], student_id: Optional[str]):
    q = db.query(models.Result).filter(models.Result.is_published == True)  # noqa: E712
    if scope == "subject":
        if not schedule_id:
            raise HTTPException(status_code=400, detail="schedule_id is required for a subject-wise report.")
        q = q.filter(models.Result.schedule_id == schedule_id)
    elif scope == "individual":
        if not student_id:
            raise HTTPException(status_code=400, detail="student_id is required for an individual report.")
        q = q.filter(models.Result.student_id == student_id)
    # "batch" scope uses all published results (single-institution scope, C-4)
    return q.all()


def _build_summary(results) -> schemas.PerformanceReport:
    if not results:
        return schemas.PerformanceReport(
            scope="none", total_students=0, pass_rate=0, average_marks=0,
            highest_marks=0, lowest_marks=0, grade_distribution={},
        )
    percentages = [(r.marks_obtained / r.full_marks) * 100 for r in results]
    passed = [r for r in results if r.marks_obtained >= r.pass_marks]
    grade_dist = Counter([r.grade or "Ungraded" for r in results])
    return schemas.PerformanceReport(
        scope="computed",
        total_students=len(results),
        pass_rate=round(100 * len(passed) / len(results), 2),
        average_marks=round(sum(r.marks_obtained for r in results) / len(results), 2),
        highest_marks=max(r.marks_obtained for r in results),
        lowest_marks=min(r.marks_obtained for r in results),
        grade_distribution=dict(grade_dist),
    )


@router.get("/performance", response_model=schemas.PerformanceReport)
def performance_report(
    scope: str = Query(..., pattern="^(subject|batch|individual)$"),
    schedule_id: Optional[str] = None,
    student_id: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_admin_or_faculty),
):
    results = _gather_results(db, scope, schedule_id, student_id)
    return _build_summary(results)


@router.get("/performance/export")
def export_performance_csv(
    scope: str = Query(..., pattern="^(subject|batch|individual)$"),
    schedule_id: Optional[str] = None,
    student_id: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.require_admin_or_faculty),
):
    results = _gather_results(db, scope, schedule_id, student_id)
    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(["student_id", "schedule_id", "marks_obtained", "full_marks", "grade", "grade_point"])
    for r in results:
        writer.writerow([r.student_id, r.schedule_id, r.marks_obtained, r.full_marks, r.grade, r.grade_point])
    buffer.seek(0)
    return StreamingResponse(
        iter([buffer.getvalue()]), media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="performance_report_{scope}.csv"'},
    )
