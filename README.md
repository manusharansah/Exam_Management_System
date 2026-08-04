# Examination Management System (EMS)

A full-stack web application that digitises and automates the end-to-end
examination lifecycle of an academic institution — scheduling, hall and
invigilator allocation, student registration, admit cards, mark entry,
result publication, grade calculation, notifications, performance reports,
and academic transcripts.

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
    ├── AGENTS.md
    ├── components.json           # shadcn/ui config
    ├── eslint.config.js
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts
    ├── public/
    │   ├── favicon.ico
    │   └── robots.txt
    └── src/
        ├── router.tsx             # TanStack Router instance
        ├── routeTree.gen.ts       # auto-generated route tree (do not edit)
        ├── server.ts              # SSR entry — wraps @tanstack/react-start/server-entry,
        │                          # normalizes h3-swallowed 500s into a rendered error page
        ├── start.ts               # createStart(): error + CSRF middleware for server functions
        ├── styles.css             # Tailwind v4 entrypoint (@theme inline design tokens:
        │                          # Space Grotesk/DM Sans/JetBrains Mono, oklch color tokens)
        ├── routes/                # file-based routes
        │   ├── __root.tsx
        │   ├── index.tsx
        │   ├── login.tsx
        │   ├── register.tsx
        │   ├── admin.tsx
        │   ├── faculty.tsx
        │   └── student.tsx
        ├── context/
        │   └── AuthContext.tsx
        ├── components/
        │   ├── AppShell.tsx
        │   ├── NotificationBell.tsx
        │   ├── RequireRole.tsx
        │   ├── kit.tsx
        │   └── ui/                # shadcn/ui primitives (button, dialog, table, ...)
        ├── features/              # role-scoped feature modules (replaces old pages/)
        │   ├── admin/
        │   │   ├── OverviewTab.tsx
        │   │   ├── SchedulesTab.tsx
        │   │   ├── HallsTab.tsx
        │   │   ├── ResultsTab.tsx
        │   │   ├── GradeScaleTab.tsx
        │   │   ├── ReportsTab.tsx
        │   │   └── UsersTab.tsx
        │   ├── faculty/
        │   │   ├── InvigilationsTab.tsx
        │   │   └── EnterMarksTab.tsx
        │   └── student/
        │       ├── ExamsTab.tsx
        │       └── MyResultsTab.tsx
        ├── hooks/
        │   └── use-mobile.tsx
        └── lib/
            ├── api.ts             # typed fetch wrapper for the backend API
            ├── error-capture.ts
            ├── error-page.ts
            ├── lovable-error-reporting.ts
            └── utils.ts
```

---

## Getting started

### Prerequisites

- **Python 3.12** (recommended — see the version note above)
- **Node.js 18+** and **npm**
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

### 2. Frontend (React + TypeScript + TanStack Start)

```bash
cd frontend
npm install
npm run dev
```

This starts the Vite dev server for the TanStack Start app (port is
assigned by Vite/the sandbox config — check your terminal output for the
exact URL). In dev, requests to `/api/*` are automatically proxied to the
FastAPI backend at `http://127.0.0.1:8000` (see the `proxy` block in
`vite.config.ts`); override the target with the `API_PROXY_TARGET` env var
if your backend runs elsewhere. Log in with any of the demo accounts above
— the JWT is stored in `localStorage` under the key `ems_token`.

Other available scripts:

```bash
npm run build       # production build (client + SSR server bundle, via Nitro)
npm run build:dev    # production build in development mode (unminified, for debugging)
npm run preview      # locally preview the production build
npm run lint         # eslint .
npm run format       # prettier --write .
```

### 3. Production build & deploy

```bash
cd frontend
npm run build
```

This is an SSR app: the build produces both the client bundle and a server
bundle via **Nitro**, whose target defaults to **Cloudflare** (per the
`tanstackStart.server.entry: "server"` config in `vite.config.ts`, which
points Nitro at `src/server.ts` as the SSR entry). Deploy the built server
bundle to your target platform rather than serving a static folder; if you
need a different deploy target than Cloudflare, set Nitro's `preset` option
in the Vite config accordingly.

In production, point the frontend at your deployed backend by setting the
`VITE_API_BASE` build-time env var (the app falls back to `/api` — i.e. the
dev proxy path — if it's unset).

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

**Frontend: `routeTree.gen.ts` is out of date or routes aren't picked up.**
This file is auto-generated by `@tanstack/router-plugin` from the contents
of `src/routes/`. Do not hand-edit it — stop the dev server, add or change
route files, and restart `npm run dev` to regenerate it automatically.

**Frontend: adding Vite plugins manually causes duplicate-plugin errors.**
`vite.config.ts` uses `@lovable.dev/vite-tanstack-config`, which already
wires up TanStack devtools, `tanstackStart`, `@vitejs/plugin-react`,
`@tailwindcss/vite`, `vite-tsconfig-paths`, and Nitro. Don't add any of
these again in `vite.config.ts` — pass extra config through the `vite: {}`
key of `defineConfig()` instead.

**Frontend: SSR requests return a generic 500 error page instead of a
stack trace.**
`src/server.ts` catches unhandled errors (including ones h3 silently
converts into a JSON `{"unhandled":true}` 500 response) and renders a
generic error page in their place. Check the server logs (`console.error`
output) for the real error — it's logged there before the generic page is
returned to the client.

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
- **Frontend framework**: TanStack Start (SSR) on TanStack Router, with
  shadcn/ui (Radix + `class-variance-authority`) and Tailwind CSS v4 for
  styling, and TanStack Query for server-state fetching.
- **Design system**: "Slate & Steel" palette using oklch color tokens,
  Space Grotesk for headings, DM Sans for body text, and JetBrains Mono
  for monospace — defined in `src/styles.css`. Never hardcode colors in
  components; use the semantic tokens.

---

## License

Submitted as academic coursework for Software Engineering, Institute of
Engineering, Tribhuvan University. Free to reuse for learning purposes.
