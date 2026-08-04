"""Pydantic schemas for request validation and response serialization."""
from datetime import date, time, datetime
from typing import Optional, List
from pydantic import BaseModel, EmailStr, Field, ConfigDict


# ---------- Auth / Users ----------

class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str = Field(min_length=6)
    role: str = Field(pattern="^(admin|faculty|student)$")
    department: Optional[str] = None
    roll_number: Optional[str] = None
    semester: Optional[int] = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: str
    department: Optional[str] = None
    roll_number: Optional[str] = None
    semester: Optional[int] = None
    is_verified: bool


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class RoleUpdate(BaseModel):
    role: str = Field(pattern="^(admin|faculty|student)$")


# ---------- Exam Schedule ----------

class ScheduleCreate(BaseModel):
    subject_name: str
    subject_code: str
    exam_date: date
    start_time: time
    duration_minutes: int = Field(gt=0)
    exam_type: str = Field(pattern="^(internal|final)$")
    eligible_batch: str


class ScheduleOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    subject_name: str
    subject_code: str
    exam_date: date
    start_time: time
    duration_minutes: int
    exam_type: str
    eligible_batch: str
    status: str
    created_by: str


# ---------- Exam Hall / Allocation ----------

class HallCreate(BaseModel):
    name: str
    location: Optional[str] = None
    capacity: int = Field(gt=0)


class HallOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    location: Optional[str] = None
    capacity: int


class HallAllocationCreate(BaseModel):
    hall_id: str
    seats_reserved: int = Field(gt=0)


class HallAllocationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    schedule_id: str
    hall_id: str
    seats_reserved: int
    hall: HallOut


# ---------- Invigilation ----------

class InvigilationCreate(BaseModel):
    faculty_id: str
    hall_id: Optional[str] = None


class InvigilationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    schedule_id: str
    faculty_id: str
    hall_id: Optional[str] = None
    status: str


# ---------- Registration ----------

class RegistrationCreate(BaseModel):
    schedule_id: str


class RegistrationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    schedule_id: str
    registered_at: datetime
    status: str
    seat_number: Optional[int] = None


# ---------- Results ----------

class ResultCreate(BaseModel):
    schedule_id: str
    student_id: str
    marks_obtained: float = Field(ge=0)
    full_marks: float = Field(gt=0)
    pass_marks: float = Field(ge=0)


class ResultOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    schedule_id: str
    student_id: str
    marks_obtained: float
    full_marks: float
    pass_marks: float
    grade: Optional[str] = None
    grade_point: Optional[float] = None
    status: str
    is_published: bool


class GradeScaleCreate(BaseModel):
    grade: str
    min_percent: float
    max_percent: float
    grade_point: float


class GradeScaleOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    grade: str
    min_percent: float
    max_percent: float
    grade_point: float


# ---------- Notifications ----------

class NotificationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    message: str
    sent_at: datetime
    is_read: bool


# ---------- Reports ----------

class PerformanceReport(BaseModel):
    scope: str
    total_students: int
    pass_rate: float
    average_marks: float
    highest_marks: float
    lowest_marks: float
    grade_distribution: dict
