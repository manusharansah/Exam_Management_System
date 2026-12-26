# Examination Management System (EMS)

A full-stack web application that digitises and automates the end-to-end
examination lifecycle of an academic institution — scheduling, hall and
invigilator allocation, student registration, admit cards, mark entry,
result publication, grade calculation, notifications, performance reports,
and academic transcripts.

## Screenshots

Demo data created by `seed.py`.

| Admin | Student |
|---|---|
| ![Admin overview](docs/screenshots/admin.png) | ![Student exams](docs/screenshots/student.png) |

![Login](docs/screenshots/login.png)

Built as the Lab project for **Software Engineering**, Institute of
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
| R-1, R-2 | Student self-registration & login (JWT session); admins grant other roles | All |
| R-3, R-14 | Create, conflict-check, and publish exam schedules | Admin |
| R-4 | Allocate examination halls with capacity/booking checks | Admin |
| R-5 | Assign invigilators with double-booking prevention | Admin |
| R-6 | Student self-registration for published exams | Student |
| R-7 | Downloadable PDF admit card (hall, seat, timetable) | Student |
| R-8 | Mark entry with full-marks validation (faculty: exams they are assigned to) | Faculty |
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
| Frontend | React 19 + TypeScript, **TanStack Start** (SSR) on **TanStack Router** |
| Bundler / dev server | Vite 8, via `@lovable.dev/vite-tanstack-config` |
| UI components | shadcn/ui (Radix primitives) + `class-variance-authority` |
| Styling | Tailwind CSS v4 (CSS-based config, no `tailwind.config.*` file) |
| Data/forms | TanStack Query, React Hook Form + Zod |
| Build/deploy target | Nitro (defaults to Cloudflare, see note below) |
| Package manager | npm |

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
backend/
  app/            FastAPI app: models, schemas, auth and one router per feature
  seed.py         demo users, hall, grade scale and one published exam
  requirements.txt
frontend/
  src/routes/     login, register and the admin, faculty and student dashboards
  src/features/   tabs for each role
  src/lib/api.ts  API client
```

## Run it locally

Needs Python 3.12 and Node.js (checked with Node 24).

```bash
cd backend
python3.12 -m venv venv && source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
python seed.py
uvicorn app.main:app --reload      # API on http://127.0.0.1:8000, docs at /docs
```

```bash
cd frontend
npm install                        # package-lock.json is out of date, so `npm ci` fails
npm run dev
```

The dev server proxies `/api` to the backend. Environment variables:
`EMS_SECRET_KEY` (token signing key; set it anywhere but local development), `API_PROXY_TARGET` (dev proxy target) and `VITE_API_BASE` (API URL for builds).

Demo accounts, for local use only:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@ems.edu` | `admin123` |
| Faculty | `faculty@ems.edu` | `faculty123` |
| Student | `student@ems.edu` | `student123` |

## Status

Coursework project. `npm run build` succeeds. `npm run lint` and `tsc --noEmit`
currently report errors. Deployment is not covered or verified here.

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
- **Frontend framework**: TanStack Start (SSR) on TanStack Router, with
  shadcn/ui (Radix + `class-variance-authority`) and Tailwind CSS v4 for
  styling, and TanStack Query for server-state fetching.
- **Design system**: "Slate & Steel" palette using oklch color tokens,
  Space Grotesk for headings, DM Sans for body text, and JetBrains Mono
  for monospace — defined in `src/styles.css`. Never hardcode colors in
  components; use the semantic tokens.

## Credits

The frontend was generated and iterated with [Lovable](https://lovable.dev).
