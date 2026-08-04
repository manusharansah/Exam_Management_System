"""SQLAlchemy models corresponding to the class diagram (User, ExamSchedule,
ExamHall, HallAllocation, Invigilation, ExamRegistration, AdmitCard, Result,
GradeScale, Notification)."""
import enum
import uuid
from datetime import datetime

from sqlalchemy import (
    Column, String, Integer, Float, Boolean, DateTime, Date, Time,
    ForeignKey, Enum, Text, UniqueConstraint
)
from sqlalchemy.orm import relationship

from .database import Base


def gen_uuid():
    return str(uuid.uuid4())


class RoleEnum(str, enum.Enum):
    admin = "admin"
    faculty = "faculty"
    student = "student"


class ScheduleStatus(str, enum.Enum):
    draft = "Draft"
    published = "Published"


class RegistrationStatus(str, enum.Enum):
    pending = "Pending"
    confirmed = "Confirmed"


class ResultStatus(str, enum.Enum):
    pending = "Pending Approval"
    approved = "Approved"
    published = "Published"


class ExamType(str, enum.Enum):
    internal = "internal"
    final = "final"


class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=gen_uuid)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False, index=True)
    password_hash = Column(String, nullable=False)
    role = Column(Enum(RoleEnum), nullable=False)
    department = Column(String, nullable=True)
    roll_number = Column(String, nullable=True)
    semester = Column(Integer, nullable=True)
    is_verified = Column(Boolean, default=True)  # auto-verified for demo purposes
    created_at = Column(DateTime, default=datetime.utcnow)

    registrations = relationship("ExamRegistration", back_populates="student")
    invigilations = relationship("Invigilation", back_populates="faculty")
    notifications = relationship("Notification", back_populates="recipient")


class ExamSchedule(Base):
    __tablename__ = "exam_schedules"

    id = Column(String, primary_key=True, default=gen_uuid)
    subject_name = Column(String, nullable=False)
    subject_code = Column(String, nullable=False)
    exam_date = Column(Date, nullable=False)
    start_time = Column(Time, nullable=False)
    duration_minutes = Column(Integer, nullable=False)
    exam_type = Column(Enum(ExamType), nullable=False, default=ExamType.internal)
    eligible_batch = Column(String, nullable=False)  # e.g. "2080 BCT" or semester tag
    status = Column(Enum(ScheduleStatus), default=ScheduleStatus.draft)
    created_by = Column(String, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    hall_allocations = relationship("HallAllocation", back_populates="schedule", cascade="all,delete")
    invigilations = relationship("Invigilation", back_populates="schedule", cascade="all,delete")
    registrations = relationship("ExamRegistration", back_populates="schedule", cascade="all,delete")
    results = relationship("Result", back_populates="schedule", cascade="all,delete")


class ExamHall(Base):
    __tablename__ = "exam_halls"

    id = Column(String, primary_key=True, default=gen_uuid)
    name = Column(String, nullable=False)
    location = Column(String, nullable=True)
    capacity = Column(Integer, nullable=False)

    allocations = relationship("HallAllocation", back_populates="hall")


class HallAllocation(Base):
    """Links an ExamSchedule to an ExamHall (R-4)."""
    __tablename__ = "hall_allocations"
    __table_args__ = (UniqueConstraint("schedule_id", "hall_id", name="uq_schedule_hall"),)

    id = Column(String, primary_key=True, default=gen_uuid)
    schedule_id = Column(String, ForeignKey("exam_schedules.id"), nullable=False)
    hall_id = Column(String, ForeignKey("exam_halls.id"), nullable=False)
    seats_reserved = Column(Integer, default=0)

    schedule = relationship("ExamSchedule", back_populates="hall_allocations")
    hall = relationship("ExamHall", back_populates="allocations")


class Invigilation(Base):
    """Faculty assigned to invigilate an exam session (R-5)."""
    __tablename__ = "invigilations"
    __table_args__ = (UniqueConstraint("schedule_id", "faculty_id", name="uq_schedule_faculty"),)

    id = Column(String, primary_key=True, default=gen_uuid)
    schedule_id = Column(String, ForeignKey("exam_schedules.id"), nullable=False)
    faculty_id = Column(String, ForeignKey("users.id"), nullable=False)
    hall_id = Column(String, ForeignKey("exam_halls.id"), nullable=True)
    status = Column(String, default="Assigned")

    schedule = relationship("ExamSchedule", back_populates="invigilations")
    faculty = relationship("User", back_populates="invigilations")


class ExamRegistration(Base):
    """Student registration for an exam session (R-6)."""
    __tablename__ = "exam_registrations"
    __table_args__ = (UniqueConstraint("schedule_id", "student_id", name="uq_schedule_student"),)

    id = Column(String, primary_key=True, default=gen_uuid)
    student_id = Column(String, ForeignKey("users.id"), nullable=False)
    schedule_id = Column(String, ForeignKey("exam_schedules.id"), nullable=False)
    registered_at = Column(DateTime, default=datetime.utcnow)
    status = Column(Enum(RegistrationStatus), default=RegistrationStatus.confirmed)
    seat_number = Column(Integer, nullable=True)

    student = relationship("User", back_populates="registrations")
    schedule = relationship("ExamSchedule", back_populates="registrations")
    admit_card = relationship("AdmitCard", back_populates="registration", uselist=False, cascade="all,delete")


class AdmitCard(Base):
    """Generated admit card for a confirmed registration (R-7)."""
    __tablename__ = "admit_cards"

    id = Column(String, primary_key=True, default=gen_uuid)
    registration_id = Column(String, ForeignKey("exam_registrations.id"), nullable=False, unique=True)
    student_id = Column(String, ForeignKey("users.id"), nullable=False)
    issued_at = Column(DateTime, default=datetime.utcnow)
    is_valid = Column(Boolean, default=True)

    registration = relationship("ExamRegistration", back_populates="admit_card")


class GradeScale(Base):
    """Grade boundary configuration used for grade calculation (R-10, C-1)."""
    __tablename__ = "grade_scale"

    id = Column(String, primary_key=True, default=gen_uuid)
    grade = Column(String, nullable=False)
    min_percent = Column(Float, nullable=False)
    max_percent = Column(Float, nullable=False)
    grade_point = Column(Float, nullable=False)


class Result(Base):
    """Mark entry + published result record (R-8, R-9, R-10)."""
    __tablename__ = "results"
    __table_args__ = (UniqueConstraint("schedule_id", "student_id", name="uq_result_schedule_student"),)

    id = Column(String, primary_key=True, default=gen_uuid)
    schedule_id = Column(String, ForeignKey("exam_schedules.id"), nullable=False)
    student_id = Column(String, ForeignKey("users.id"), nullable=False)
    marks_obtained = Column(Float, nullable=False)
    full_marks = Column(Float, nullable=False)
    pass_marks = Column(Float, nullable=False)
    grade = Column(String, nullable=True)
    grade_point = Column(Float, nullable=True)
    status = Column(Enum(ResultStatus), default=ResultStatus.pending)
    submitted_by = Column(String, ForeignKey("users.id"), nullable=False)
    submitted_at = Column(DateTime, default=datetime.utcnow)
    approved_by = Column(String, ForeignKey("users.id"), nullable=True)
    approved_at = Column(DateTime, nullable=True)
    is_published = Column(Boolean, default=False)

    schedule = relationship("ExamSchedule", back_populates="results")


class Notification(Base):
    """In-app / email notification record (R-11)."""
    __tablename__ = "notifications"

    id = Column(String, primary_key=True, default=gen_uuid)
    recipient_id = Column(String, ForeignKey("users.id"), nullable=False)
    message = Column(Text, nullable=False)
    sent_at = Column(DateTime, default=datetime.utcnow)
    is_read = Column(Boolean, default=False)

    recipient = relationship("User", back_populates="notifications")
