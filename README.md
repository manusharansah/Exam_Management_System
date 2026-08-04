# Examination Management System (EMS)

A full-stack web application that digitises and automates the end-to-end
examination lifecycle of an academic institution — scheduling, hall and
invigilator allocation, student registration, admit cards, mark entry,
result publication, grade calculation, notifications, performance reports,
and academic transcripts.

Built as the Lab 1 project for **Software Engineering**, Institute of
Engineering, Advanced College of Engineering and Management (Tribhuvan
University), based on the accompanying Software Requirement Specification,
use-case diagram, and class diagram.

---

## Features

The system implements three roles — **Admin**, **Faculty**, and
**Student** — each restricted to their own dashboard and permissions
(Role-Based Access Control, R-15).

| Requirement | Feature | Role |
|---|---|---|
| R-1, R-2 | Registration & login (JWT session) | All |
| R-3, R-14 | Create, conflict-check, and publish exam schedules | Admin |
| R-4 | Allocate examination halls with capacity/booking checks | Admin |
| R-5 | Assign invigilators with double-booking prevention | Admin |
| R-6 | Student self-registration for published exams | Student |
| R-7 | Downloadable PDF admit card (hall, seat, timetable) | Student |
| R-8 | Mark entry with full-marks validation | Faculty |
| R-9 | Review, approve, and publish results | Admin |
| R-10 | Automatic grade / grade-point calculation from a configurable scale | System |
| R-11 | In-app notifications on schedule publication, invigilator assignment, and result release | All |
| R-12 | Subject-wise / batch-wise performance reports with CSV export | Admin |
| R-13 | Official PDF academic transcript with CGPA | Student |
| R-15 | Role-based access control enforced on every API endpoint | All |

Non-functional requirements addressed: stateless JWT auth for scalability
(NR-2), bcrypt password hashing (NR-5), server-side role checks on every
request so unauthorised data is never returned (NR-4), and database-level
uniqueness constraints to prevent duplicate/overwritten records (NR-3).

---

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Python 3.12 (see note below), FastAPI, SQLAlchemy ORM |
| Database | SQLite (file-based, zero setup) |
| Auth | JWT (python-jose) + bcrypt password hashing |
| PDF generation | ReportLab (admit cards, transcripts) |
| Frontend | React 18, React Router, Vite |
| Styling | Hand-written CSS design system (no framework) |

> **A note on Python version:** this project is pinned and tested against
> **Python 3.12**. `SQLAlchemy==2.0.30` and `passlib`/`bcrypt==4.0.1` (both
> pinned in `requirements.txt`) have known incompatibilities with early
> Python 3.13 builds — you may hit a `TypeError: Can't replace canonical
> symbol for '__firstlineno__'` on import, or an `AttributeError: module
> 'bcrypt' has no attribute '__about__'` on login. If you only have Python
> 3.13 installed, either install 3.12 alongside it (see
> [Troubleshooting](#troubleshooting)) or upgrade `sqlalchemy` to `>=2.0.36`
> in `requirements.txt` — but 3.12 is the safest, best-tested option.

---

## Project structure

```
ems/
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI app + router registration
│   │   ├── database.py      # SQLAlchemy engine/session (SQLite)
│   │   ├── models.py        # ORM models (matches the class diagram)
│   │   ├── schemas.py       # Pydantic request/response schemas
│   │   ├── auth.py          # JWT issuing, hashing, RBAC dependencies
│   │   ├── utils.py         # Notification + grade calculation helpers
│   │   └── routers/
│   │       ├── auth.py            # R-1, R-2
│   │       ├── users.py           # R-15
│   │       ├── schedules.py       # R-3, R-14
│   │       ├── halls.py           # R-4
│   │       ├── invigilations.py   # R-5
│   │       ├── registrations.py   # R-6
│   │       ├── admit_cards.py     # R-7
│   │       ├── results.py         # R-8, R-9, R-10
│   │       ├── notifications.py   # R-11
│   │       ├── reports.py         # R-12
│   │       └── transcripts.py     # R-13
│   ├── seed.py               # demo data (admin/faculty/student + sample exam)
│   └── requirements.txt
│
└── frontend/
    ├── src/
    │   ├── api.js                 # fetch wrapper for the backend API
    │   ├── context/AuthContext.jsx
    │   ├── components/            # Layout, NotificationBell, ProtectedRoute, StatusBadge
    │   └── pages/
    │       ├── Login.jsx, Register.jsx
    │       ├── admin/     # Schedules, Halls, Results, Grading, Reports, Users
    │       ├── faculty/   # Invigilations, Enter Marks
    │       └── student/   # Exams & Admit Cards, Results & Transcript
    └── package.json
```

---

## Getting started

### Prerequisites

- **Python 3.12** (recommended — see the version note above)
- **Node.js 18+** and npm
- No external database needed — SQLite is file-based and requires zero setup

### 1. Backend (FastAPI)

If you have multiple Python versions installed, create the virtual
environment with an **explicit path** to Python 3.12 rather than plain
`python3`, to avoid your shell silently picking up the wrong interpreter:

```bash
cd backend

# macOS (Homebrew) example — adjust the path to match your system:
# find yours with: ls /opt/homebrew/Cellar/python@3.12/*/bin/
/opt/homebrew/Cellar/python@3.12/*/bin/python3.12 -m venv venv

# Linux / generic:
# python3.12 -m venv venv

# Windows:
# py -3.12 -m venv venv

source venv/bin/activate        # Windows: venv\Scripts\activate

# Sanity check — should print 3.12.x:
python -c "import sys; print(sys.version)"

pip install --upgrade pip
pip install -r requirements.txt

python seed.py                  # creates demo accounts + a sample published exam
uvicorn app.main:app --reload   # runs on http://127.0.0.1:8000
```

Interactive API docs are available at `http://127.0.0.1:8000/docs` once the
server is running.

**Demo accounts created by `seed.py`:**

| Role | Email | Password |
|---|---|---|
| Admin | `admin@ems.edu` | `admin123` |
| Faculty | `faculty@ems.edu` | `faculty123` |
| Student | `student@ems.edu` | `student123` |

### 2. Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev                     # runs on http://127.0.0.1:5173
```

The Vite dev server proxies `/api/*` requests to the backend on port 8000
(see `vite.config.js`), so no manual CORS configuration is needed for local
development. Log in with any of the demo accounts above.

### 3. Production build

```bash
cd frontend
npm run build      # outputs static assets to frontend/dist
```

Serve `frontend/dist` with any static file host, and point
`VITE_API_BASE` (build-time env var) at your deployed backend URL.

---

## Troubleshooting

**`which python` / `which pip` inside an activated venv points outside the
`venv/` folder, or packages seem to install but don't take effect.**
Your shell has cached an older path to a global Python from before the venv
was created or recreated. Run `hash -r` to clear zsh/bash's command cache,
then re-check with `which python`, `which pip`, and `which uvicorn` — all
three should point inside `backend/venv/bin/`. If `uvicorn` still resolves
elsewhere, run it as a module so it's forced through the active venv's
interpreter: `python -m uvicorn app.main:app --reload`.

**`TypeError: Can't replace canonical symbol for '__firstlineno__' with new
int value ...` on startup.**
This is a known incompatibility between `SQLAlchemy==2.0.30` and early
Python 3.13 builds. Either recreate your venv with Python 3.12 (recommended,
see above), or upgrade SQLAlchemy: `pip install --upgrade "sqlalchemy>=2.0.36,<2.1"`
and update the pin in `requirements.txt` to match.

**`AttributeError: module 'bcrypt' has no attribute '__about__'` or
`ValueError: password cannot be longer than 72 bytes` on login.**
This means `passlib` loaded an incompatible `bcrypt` version — usually
because a global Python/bcrypt install is shadowing the venv's pinned
`bcrypt==4.0.1` (see the `hash -r` fix above). If `which uvicorn` correctly
points into `venv/bin/` and the error persists, force-reinstall the pinned
version inside the venv: `pip install "bcrypt==4.0.1" --force-reinstall`,
then confirm with `python -c "import bcrypt; print(bcrypt.__version__)"`.

**A venv created earlier shows two different `site-packages` folders (e.g.
both `venv/lib/python3.12/site-packages` and `venv/lib/python3.13/site-packages`).**
This happens if the system's default `python3` changed (e.g. via a Homebrew
or python.org upgrade) after the venv was first created, silently splitting
it between two interpreter versions. There's no reliable partial fix —
delete the venv (`rm -rf venv`) and recreate it with an explicit
`python3.12` path as shown above.

---

## Design notes & assumptions

- **Eligible batch matching**: a student's `department` field is used to
  represent their batch (e.g. `"2080-BCT"`) so schedules created for that
  batch are visible only to matching students, per R-6's eligibility check.
- **Grading policy (C-1)**: results cannot be published until an
  administrator has configured at least one grade band under
  *Grading Policy*. Marks can still be entered and reviewed beforehand.
- **Registration window (R-6)**: a student may register for any
  *Published* schedule whose exam date has not yet passed.
- **Notifications (R-11)**: dispatched in-app automatically when a
  schedule is published, an invigilator is assigned, or results are
  published. Email dispatch is stubbed for this demo (`utils.notify`) —
  swap in an SMTP/email provider call for production use.
- **Single-institution scope (C-4)**: as in the SRS, this version supports
  one institution/campus; multi-tenant support is a future enhancement.

---

## License

Submitted as academic coursework for Software Engineering, Institute of
Engineering, Tribhuvan University. Free to reuse for learning purposes.
