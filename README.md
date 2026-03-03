# BJJ Simple Digital Scoring Tool

Simple digital scoring tool that referees or organizers can use to track points, penalties, advantages, and match time in real-time during a BJJ match.

## Stack

- **Backend**: Django + Django REST Framework + Postgres
- **Frontend**: Next.js (App Router) + React + Tailwind CSS
- **Package manager**: pnpm (frontend)

## Structure

- `backend/` – Django project (`bjj_scoring`) and `scoring` app
- `frontend/` – Next.js app (App Router) with Tailwind, ESLint, Prettier
- `infra/` – `docker-compose.yml` for Postgres

## Backend setup

1. Create and activate a virtualenv.
2. Install dependencies:

```bash
cd backend
python -m pip install -r requirements.txt
```

3. Copy environment example and adjust if needed:

```bash
cp .env.example .env
```

4. Start Postgres:

```bash
cd ../infra
docker compose up -d
```

5. Run migrations and start the dev server:

```bash
cd ../backend
python manage.py migrate
python manage.py runserver
```

The API will be available at `http://localhost:8000/api/`.

### Run without Postgres (SQLite)

If you don't have Postgres or Docker, you can use SQLite for local development:

```bash
cd backend
USE_SQLITE=true python3 manage.py migrate
USE_SQLITE=true python3 manage.py createsuperuser
USE_SQLITE=true python3 manage.py runserver
```

Or export once: `export USE_SQLITE=true`, then run `python3 manage.py migrate` etc.

### If `apt install` or `pip install` fails (network/DNS)

Errors like **"Temporary failure resolving 'in.archive.ubuntu.com'"** or **"Network is unreachable"** mean your machine cannot reach the internet. Fix that first, then retry installs.

1. **Check internet**: Open a browser and load https://google.com. If it fails, fix Wi‑Fi or cable.
2. **Try different DNS** (often fixes "Temporary failure resolving"):
   - Ubuntu: Settings → Network → your connection → IPv4 → set "DNS" to `8.8.8.8,8.8.4.4` (or use "Automatic" if it was manual).
   - Or from terminal (temporary):
     ```bash
     echo "nameserver 8.8.8.8" | sudo tee /etc/resolv.conf
     ```
   - Then run again:
     ```bash
     sudo apt update
     sudo apt install python3-django python3-djangorestframework python3-psycopg2 python3-django-cors-headers python3-dotenv
     ```
3. **If you're on IPv6** and see "Network is unreachable" for IPv6 addresses, try disabling IPv6 or use a network that has working IPv6 (e.g. mobile hotspot) and retry.

After network works, use either **apt** (above) or a **venv + pip**:
`python3 -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt`

### Core models

- `Player` – competitors (name, team, belt, weight class)
- `Match` – links red/blue players, duration, status
- `ScoreEvent` – event log (competitor, event type, points/advantages/penalties deltas, time in match, undone flag)

The current score is always calculated from the ordered `ScoreEvent` log rather than stored totals.

## Frontend setup

1. Install pnpm if you do not have it:

```bash
npm install -g pnpm
```

2. Install frontend dependencies:

```bash
cd frontend
pnpm install
```

3. Create a `.env.local` file if you want to override the API base URL:

```bash
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api
```

4. Run the Next.js dev server:

```bash
pnpm dev
```

The UI will be available at `http://localhost:3000/`.

## Linting & Formatting

In `frontend/`:

- **Lint**:

```bash
pnpm lint
```

- **Format**:

```bash
pnpm format
```

In `backend/` you can use the configured tools once installed:

- `black` for formatting
- `isort` for import ordering
- `ruff` for linting

