# EduSpark — database setup & population

Use this after cloning the repo on a **new machine**. Git stores **code and migrations only**; PostgreSQL data must be created with `migrate` + seed commands (or restored from a backup).

---

## What you need installed

| Tool | Purpose |
|------|---------|
| **Python 3.11+** | Django backend |
| **PostgreSQL** | Database (recommended) |
| **Node.js 18+** | Vite frontend (`Update design as specified`) |

---

## Step 1 — PostgreSQL database

1. Install PostgreSQL and start the service.
2. Create an empty database, for example:
   - Database name: `eduspark_db`
   - User / password: match what you put in `.env`

**psql example:**

```sql
CREATE DATABASE eduspark_db;
```

---

## Step 2 — Backend environment

1. Go to the backend folder:

   ```powershell
   cd "path\to\Eduspark-\backend"
   ```

2. Create a virtual environment and install dependencies:

   ```powershell
   python -m venv .venv
   .\.venv\Scripts\pip install -r requirements.txt
   ```

3. Create **`backend/.env`** (do **not** commit this file). Copy **`backend/.env.example`** to `.env` and fill in values. Each block in that file says **where to get the key** (all free options for local dev). Optional frontend overrides: **`Update design as specified/.env.example`**.

   | You want | Fill in | Free source |
   |----------|---------|-------------|
   | Database | `DATABASE_URL` | [PostgreSQL](https://www.postgresql.org/download/windows/) on your PC |
   | Google button | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | [Google Cloud Console](https://console.cloud.google.com/) → OAuth **Web** client |
   | AI tutor | `GEMINI_API_KEY` | [Google AI Studio](https://aistudio.google.com/apikey) |
   | OTP to real inbox | `EMAIL_*` SMTP | Gmail [App Password](https://myaccount.google.com/apppasswords) or [Brevo](https://www.brevo.com/) free tier |
   | OTP in dev only | *(nothing)* | Default: code prints in the `runserver` terminal |

   If `DATABASE_URL` is empty, Django falls back to SQLite (fine for quick tries; production-style setup should use Postgres).

---

## Step 3 — Apply migrations (empty schema)

```powershell
cd "path\to\Eduspark-\backend"
.\.venv\Scripts\python.exe manage.py migrate
```

You should see all app migrations applied with no errors.

---

## Step 4 — Populate curriculum (classes, boards, subjects, chapters)

**Recommended for normal use** — full catalog (Classes I–XII) with chapter titles per subject:

```powershell
.\.venv\Scripts\python.exe manage.py seed_curriculum --chapters 10
```

- `--chapters 10` → up to 10 chapters per subject (increase if you want more).
- Safe to run again; it upserts catalog data.

**Alternative — demo pack** (curriculum + sample users + Class 10 Science showcase, badges, extra quiz/demo content):

```powershell
.\.venv\Scripts\python.exe manage.py seed_data
```

Demo accounts created by `seed_data`:

| Email | Password | Role |
|-------|----------|------|
| `admin@eduspark.com` | `admin123` | Admin |
| `student@eduspark.com` | `student123` | Student (Class X CBSE demo profile) |

You do **not** need both `seed_curriculum` and `seed_data` on a fresh DB unless you want the extra demo content after a minimal curriculum seed.

---

## Step 5 — Chapter tab content (Information, Sources, Important Questions)

Fills at least **5 items per tab** per chapter (Wikipedia summaries + curated links + important questions). **Requires internet.**

**All chapters** (can take a long time):

```powershell
.\.venv\Scripts\python.exe manage.py seed_chapter_content
```

**One class / subject:**

```powershell
.\.venv\Scripts\python.exe manage.py seed_chapter_content --class-level 11 --subject Chemistry
```

**Single chapter:**

```powershell
.\.venv\Scripts\python.exe manage.py seed_chapter_content --chapter-id 3777
```

**Replace existing seeded content for that scope:**

```powershell
.\.venv\Scripts\python.exe manage.py seed_chapter_content --class-level 11 --subject Mathematics --force
```

**Useful flags:**

| Flag | Meaning |
|------|---------|
| `--limit N` | Process at most N chapters |
| `--no-internet` | Template-only content (no Wikipedia) |
| `--force` | Delete and re-seed content for matching chapters |

**Note:** The API can also seed a chapter **on first open** if it has no content. Bulk `seed_chapter_content` is faster before a demo or class trial.

---

## Step 6 — Run the app

**Backend:**

```powershell
cd "path\to\Eduspark-\backend"
.\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8000
```

**Frontend:**

```powershell
cd "path\to\Eduspark-\Update design as specified"
npm install
npm run dev
```

Open the URL Vite prints (often `http://localhost:8443`). Sign up or use demo users from Step 4.

---

## Quick reference — fresh laptop checklist

```text
[ ] PostgreSQL database created
[ ] backend/.env configured (DATABASE_URL, CORS)
[ ] pip install -r requirements.txt
[ ] manage.py migrate
[ ] manage.py seed_curriculum --chapters 10   OR   manage.py seed_data
[ ] manage.py seed_chapter_content            (optional but recommended)
[ ] runserver + npm run dev
[ ] Sign in / register and open a subject chapter
```

---

## Copy the **exact** database from another PC (optional)

To move users, progress, and all seeded rows without re-running seeds:

**On the machine that has the data:**

```powershell
pg_dump -U postgres -d eduspark_db -F c -f eduspark_backup.dump
```

Copy `eduspark_backup.dump` to the new laptop, create empty `eduspark_db`, then:

```powershell
pg_restore -U postgres -d eduspark_db eduspark_backup.dump
```

Still run **`migrate`** on the new laptop if the Git branch has migrations newer than when the dump was taken.

---

## Troubleshooting

| Symptom | What to try |
|---------|----------------|
| `connection refused` to Postgres | Check service running, `DATABASE_URL` user/password/db name |
| Login works but no subjects | Run `seed_curriculum` or `seed_data` |
| Chapter tabs empty / “loading…” | Run `seed_chapter_content` for that subject; restart Django after code updates |
| Google Sign-In missing | Set `GOOGLE_CLIENT_ID` in `backend/.env`; authorized origins must include your frontend URL |
| CORS errors | Add frontend origin to `CORS_ALLOWED_ORIGINS` in `.env` |

---

## Management commands summary

| Command | Purpose |
|---------|---------|
| `migrate` | Create/update tables from migrations |
| `seed_curriculum [--chapters N]` | Classes, boards, subjects, chapter outlines |
| `seed_data` | Demo users + curriculum + showcase content |
| `seed_chapter_content` | Per-chapter Information / Sources / Important questions |

All commands assume the working directory is **`backend`** and the venv Python is used.