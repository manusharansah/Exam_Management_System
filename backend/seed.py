"""Populates the database with demo users, an exam hall, a grade scale, and a
published exam schedule so the frontend has something to show immediately.

Run with:  python seed.py   (from the backend/ directory, after installing requirements)
"""
from datetime import date, time, timedelta

from app.database import SessionLocal, engine
from app import models
from app.auth import hash_password

models.Base.metadata.create_all(bind=engine)
db = SessionLocal()

DEMO_BATCH = "2080-BCT"


def get_or_create_user(**kwargs):
    user = db.query(models.User).filter(models.User.email == kwargs["email"]).first()
    if user:
        return user
    user = models.User(**kwargs)
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def main():
    admin = get_or_create_user(
        name="Admin User", email="admin@ems.edu", password_hash=hash_password("admin123"),
        role=models.RoleEnum.admin, department="Examination Cell", is_verified=True,
    )
    faculty = get_or_create_user(
        name="Dr. Faculty Member", email="faculty@ems.edu", password_hash=hash_password("faculty123"),
        role=models.RoleEnum.faculty, department="Electronics and Computer Engineering", is_verified=True,
    )
    student = get_or_create_user(
        name="Demo Student", email="student@ems.edu", password_hash=hash_password("student123"),
        role=models.RoleEnum.student, department=DEMO_BATCH, roll_number="ACE080BCT001", semester=6,
        is_verified=True,
    )

    if not db.query(models.GradeScale).first():
        bands = [
            ("A+", 90, 100, 4.0), ("A", 80, 89.99, 3.7), ("B+", 70, 79.99, 3.3),
            ("B", 60, 69.99, 3.0), ("C+", 50, 59.99, 2.7), ("C", 40, 49.99, 2.0),
            ("F", 0, 39.99, 0.0),
        ]
        for grade, lo, hi, gp in bands:
            db.add(models.GradeScale(grade=grade, min_percent=lo, max_percent=hi, grade_point=gp))
        db.commit()

    hall = db.query(models.ExamHall).filter(models.ExamHall.name == "Hall A").first()
    if not hall:
        hall = models.ExamHall(name="Hall A", location="Block 1, Ground Floor", capacity=60)
        db.add(hall)
        db.commit()
        db.refresh(hall)

    schedule = db.query(models.ExamSchedule).filter(models.ExamSchedule.subject_code == "SE401").first()
    if not schedule:
        schedule = models.ExamSchedule(
            subject_name="Software Engineering",
            subject_code="SE401",
            exam_date=date.today() + timedelta(days=14),
            start_time=time(10, 0),
            duration_minutes=180,
            exam_type=models.ExamType.final,
            eligible_batch=DEMO_BATCH,
            status=models.ScheduleStatus.published,
            created_by=admin.id,
        )
        db.add(schedule)
        db.commit()
        db.refresh(schedule)
        db.add(models.HallAllocation(schedule_id=schedule.id, hall_id=hall.id, seats_reserved=60))
        db.add(models.Invigilation(schedule_id=schedule.id, faculty_id=faculty.id, hall_id=hall.id, status="Assigned"))
        db.commit()

    print("Seed complete.")
    print("  Admin    -> admin@ems.edu / admin123")
    print("  Faculty  -> faculty@ems.edu / faculty123")
    print("  Student  -> student@ems.edu / student123")


if __name__ == "__main__":
    main()
    db.close()
