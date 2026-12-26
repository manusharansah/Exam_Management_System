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
