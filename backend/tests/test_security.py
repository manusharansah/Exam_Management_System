"""Run from backend/: python -m pytest tests (needs pytest and httpx<0.28)."""
import importlib

import pytest
from fastapi.testclient import TestClient
from jose import jwt
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import auth, models
from app.database import get_db
from app.main import app


@pytest.fixture
def client():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    models.Base.metadata.create_all(engine)
    Session = sessionmaker(bind=engine)

    def override():
        with Session() as db:
            yield db

    app.dependency_overrides[get_db] = override
    yield TestClient(app)
    app.dependency_overrides.clear()


def signup(client, role, **extra):
    body = {"name": "T", "email": f"{role}@example.com", "password": "secret1", "role": role, **extra}
    return client.post("/auth/register", json=body)


@pytest.mark.parametrize("role", ["admin", "faculty"])
def test_privileged_roles_cannot_self_register(client, role):
    assert signup(client, role).status_code == 403


def test_student_can_register_and_log_in(client):
    assert signup(client, "student", roll_number="R1").status_code == 201
    res = client.post("/auth/login", data={"username": "student@example.com", "password": "secret1"})
    assert res.status_code == 200
    token = res.json()["access_token"]
    assert client.get("/users/me", headers={"Authorization": f"Bearer {token}"}).status_code == 200


def test_old_default_key_is_rejected(client, monkeypatch):
    monkeypatch.delenv("EMS_SECRET_KEY", raising=False)
    importlib.reload(auth)
    assert auth.SECRET_KEY != "dev-secret-key-change-in-production"
    forged = jwt.encode({"sub": "x"}, "dev-secret-key-change-in-production", algorithm="HS256")
    assert client.get("/users/me", headers={"Authorization": f"Bearer {forged}"}).status_code == 401


def account(client, name, role):
    """Creates an account with the given role directly in the database and returns (id, headers)."""
    db_gen = app.dependency_overrides[get_db]()
    db = next(db_gen)
    user = models.User(name=name, email=f"{name}@example.com", password_hash="x", role=role)
    db.add(user)
    db.commit()
    uid = user.id
    db_gen.close()
    return uid, {"Authorization": f"Bearer {auth.create_access_token({'sub': uid})}"}


def test_only_admins_change_roles(client):
    admin_id, admin = account(client, "boss", "admin")
    _, faculty = account(client, "fac", "faculty")
    student_id, student = account(client, "stu", "student")
    url = f"/users/{student_id}/role"
    for headers in ({}, student, faculty):
        assert client.patch(url, json={"role": "admin"}, headers=headers).status_code in (401, 403)
    res = client.patch(url, json={"role": "faculty"}, headers=admin)
    assert res.status_code == 200 and res.json()["role"] == "faculty"
    assert client.patch(f"/users/{admin_id}/role", json={"role": "student"}, headers=admin).status_code == 400


def test_faculty_submit_marks_only_for_assigned_exams(client):
    _, admin = account(client, "boss", "admin")
    fac_id, faculty = account(client, "fac", "faculty")
    student_id, _ = account(client, "stu", "student")
    schedule = client.post("/schedules", headers=admin, json={
        "subject_name": "S", "subject_code": "S1", "exam_date": "2030-01-01",
        "start_time": "10:00", "duration_minutes": 60, "exam_type": "final", "eligible_batch": "b",
    }).json()
    marks = {"schedule_id": schedule["id"], "student_id": student_id,
             "marks_obtained": 50, "full_marks": 100, "pass_marks": 40}
    assert client.post("/results", json=marks, headers=faculty).status_code == 403
    assert client.post("/results", json=marks, headers=admin).status_code == 201
    client.post(f"/schedules/{schedule['id']}/invigilators", headers=admin, json={"faculty_id": fac_id})
    assert client.post("/results", json=marks, headers=faculty).status_code == 201
