"""R-13 Academic Transcript Generation."""
import io
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet

from .. import models, auth
from ..database import get_db

router = APIRouter(prefix="/transcripts", tags=["Transcripts"])


@router.get("/{student_id}")
def get_transcript(student_id: str, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    if current_user.role == "student" and current_user.id != student_id:
        raise HTTPException(status_code=403, detail="You may only download your own transcript.")

    student = db.query(models.User).filter(models.User.id == student_id, models.User.role == "student").first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found.")

    results = (
        db.query(models.Result)
        .filter(models.Result.student_id == student_id, models.Result.is_published == True)  # noqa: E712
        .all()
    )

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=20 * mm, bottomMargin=20 * mm)
    styles = getSampleStyleSheet()
    elements = [
        Paragraph("OFFICIAL ACADEMIC TRANSCRIPT", styles["Title"]),
        Spacer(1, 6 * mm),
        Paragraph(f"Student Name: {student.name}", styles["Normal"]),
        Paragraph(f"Roll Number: {student.roll_number or '-'}", styles["Normal"]),
        Paragraph(f"Department / Batch: {student.department or '-'}", styles["Normal"]),
        Spacer(1, 8 * mm),
    ]

    table_data = [["Subject", "Code", "Marks Obtained", "Full Marks", "Grade", "Grade Point"]]
    total_points, total_subjects = 0.0, 0
    for r in results:
        schedule = db.query(models.ExamSchedule).filter(models.ExamSchedule.id == r.schedule_id).first()
        table_data.append([
            schedule.subject_name if schedule else "-",
            schedule.subject_code if schedule else "-",
            f"{r.marks_obtained:g}",
            f"{r.full_marks:g}",
            r.grade or "-",
            f"{r.grade_point:g}" if r.grade_point is not None else "-",
        ])
        if r.grade_point is not None:
            total_points += r.grade_point
            total_subjects += 1

    if len(table_data) == 1:
        table_data.append(["No published results on record.", "", "", "", "", ""])

    table = Table(table_data, hAlign="LEFT")
    table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1f2937")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f3f4f6")]),
    ]))
    elements.append(table)

    cgpa = round(total_points / total_subjects, 2) if total_subjects else None
    elements.append(Spacer(1, 8 * mm))
    elements.append(Paragraph(f"Cumulative GPA (CGPA): {cgpa if cgpa is not None else 'N/A'}", styles["Heading3"]))

    doc.build(elements)
    buffer.seek(0)
    filename = f"transcript_{student.roll_number or student.id}.pdf"
    return StreamingResponse(
        buffer, media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
