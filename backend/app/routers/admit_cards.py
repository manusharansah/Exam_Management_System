"""R-7 Admit Card Generation."""
import io
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from reportlab.lib.pagesizes import A5
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas

from .. import models, auth
from ..database import get_db

router = APIRouter(prefix="/admit-cards", tags=["Admit Cards"])


def _build_pdf(student: models.User, schedule: models.ExamSchedule, registration: models.ExamRegistration, hall_name: str) -> bytes:
    buffer = io.BytesIO()
    c = canvas.Canvas(buffer, pagesize=A5)
    width, height = A5

    c.setFont("Helvetica-Bold", 16)
    c.drawCentredString(width / 2, height - 20 * mm, "EXAMINATION ADMIT CARD")
    c.setLineWidth(1)
    c.line(15 * mm, height - 24 * mm, width - 15 * mm, height - 24 * mm)

    c.setFont("Helvetica", 11)
    lines = [
        f"Student Name: {student.name}",
        f"Roll Number: {student.roll_number or '-'}",
        f"Department / Batch: {student.department or '-'}",
        "",
        f"Subject: {schedule.subject_name} ({schedule.subject_code})",
        f"Exam Type: {schedule.exam_type}",
        f"Exam Date: {schedule.exam_date}",
        f"Start Time: {schedule.start_time}",
        f"Duration: {schedule.duration_minutes} minutes",
        "",
        f"Examination Hall: {hall_name}",
        f"Seat Number: {registration.seat_number}",
        "",
        f"Registration ID: {registration.id}",
    ]
    y = height - 34 * mm
    for line in lines:
        c.drawString(15 * mm, y, line)
        y -= 7 * mm

    c.setFont("Helvetica-Oblique", 8)
    c.drawCentredString(width / 2, 10 * mm, "Bring this admit card and a valid ID to the examination hall.")
    c.showPage()
    c.save()
    buffer.seek(0)
    return buffer.read()


@router.get("/{registration_id}")
def get_admit_card(registration_id: str, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    registration = db.query(models.ExamRegistration).filter(models.ExamRegistration.id == registration_id).first()
    if not registration:
        raise HTTPException(status_code=404, detail="Registration not found.")
    if current_user.role == "student" and registration.student_id != current_user.id:
        raise HTTPException(status_code=403, detail="You may only download your own admit card.")

    schedule = db.query(models.ExamSchedule).filter(models.ExamSchedule.id == registration.schedule_id).first()
    student = db.query(models.User).filter(models.User.id == registration.student_id).first()
    allocation = db.query(models.HallAllocation).filter(models.HallAllocation.schedule_id == schedule.id).first()
    hall_name = allocation.hall.name if allocation else "To be announced"

    if not registration.admit_card:
        card = models.AdmitCard(registration_id=registration.id, student_id=student.id)
        db.add(card)
        db.commit()

    pdf_bytes = _build_pdf(student, schedule, registration, hall_name)
    filename = f"admit_card_{student.roll_number or student.id}_{schedule.subject_code}.pdf"
    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
