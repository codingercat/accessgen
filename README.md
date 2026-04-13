# AccessGen

Multi-provider accessibility content generator for **alt-text and image descriptions** — built for research and testing. Upload an image, fan out to OpenAI, Anthropic, Google, and Ollama in parallel, compare outputs side-by-side, rate them, and export a self-contained HTML report.

---

## Stack

| Layer        | Technology                                      |
|--------------|-------------------------------------------------|
| Frontend     | Next.js 14 (App Router), TypeScript, Tailwind   |
| Backend      | FastAPI (Python 3.12), SQLAlchemy 2 async        |
| Auth         | NextAuth.js (credentials) + JWT (python-jose)   |
| Database     | PostgreSQL 16                                   |
| File storage | MinIO (S3-compatible)                           |
| LLM routing  | Direct async clients per provider               |
| Container    | Docker Compose                                  |

---

## Project Structure

```
accessgen/
├── docker-compose.yml
├── frontend/                   # Next.js 14
│   ├── app/
│   │   ├── page.tsx            → redirects to /dashboard
│   │   ├── layout.tsx
│   │   ├── globals.css
│   │   ├── auth/
│   │   │   ├── login/page.tsx
│   │   │   └── signup/page.tsx
│   │   ├── dashboard/page.tsx  → stats + recent runs
│   │   ├── workspace/page.tsx  → main run creation UI
│   │   ├── history/page.tsx    → all runs, expandable
│   │   ├── admin/page.tsx      → user management
│   │   └── api/auth/[...nextauth]/route.ts
│   ├── components/
│   │   ├── layout/
│   │   │   ├── AppShell.tsx    → sidebar + nav
│   │   │   └── Providers.tsx   → SessionProvider
│   │   └── workspace/
│   │       ├── ImageDropzone.tsx
│   │       ├── ProviderSelector.tsx
│   │       └── OutputCard.tsx
│   ├── lib/
│   │   ├── api.ts              → typed axios client
│   │   └── auth.ts             → NextAuth config
│   └── types/index.ts          → shared TS types
│
└── backend/                    # FastAPI
    ├── main.py                 → app + CORS + lifespan
    ├── config.py               → pydantic-settings
    ├── database.py             → async engine + session
    ├── models/db.py            → SQLAlchemy models
    ├── middleware/auth.py      → JWT + role guards
    ├── routers/
    │   ├── auth.py             → /auth/signup, /login, /me
    │   ├── files.py            → /files/upload, /:id
    │   ├── generate.py         → /generate/run, /runs, /export
    │   └── users.py            → /users/, /stats
    ├── services/
    │   ├── llm_router.py       → parallel fan-out to all providers
    │   ├── storage.py          → MinIO upload/download
    │   └── export.py           → self-contained HTML generator
    └── migrations/             → Alembic
        ├── env.py
        └── versions/0001_initial.py
```

---

## Quick Start

### 1. Clone and configure

```bash
git clone <repo>
cd accessgen

# Backend env
cp backend/.env.example backend/.env
# Edit backend/.env — add your LLM API keys

# Frontend env
cp frontend/.env.example frontend/.env.local
```

### 2. Start with Docker Compose

```bash
docker compose up --build
```

Services:
- **Frontend** → http://localhost:3000
- **Backend API** → http://localhost:8000
- **MinIO console** → http://localhost:9001 (accessgen / accessgen_secret)
- **Postgres** → localhost:5432

### 3. Create your account

Open http://localhost:3000/auth/signup

The **first user registered becomes Admin**. All subsequent users start as Viewer until promoted.

---

## Local Development (without Docker)

### Backend

```bash
cd backend

# Python 3.12+ required
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Start Postgres and MinIO separately (or use docker compose for infra only)
docker compose up postgres minio -d

# Copy and edit env
cp .env.example .env

# Run migrations
alembic upgrade head

# Start server
uvicorn main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

---

## User Roles

| Role           | Upload | Run | History | Admin Panel |
|----------------|--------|-----|---------|-------------|
| **Admin**      | ✓      | ✓   | ✓       | ✓           |
| **Researcher** | ✓      | ✓   | ✓       | —           |
| **Tester**     | ✓      | ✓   | ✓       | —           |
| **Viewer**     | —      | —   | ✓       | —           |

Role assignment is done from the Admin panel (`/admin`).

---

## LLM Providers

| Provider      | Vision Models                                          | Notes                          |
|---------------|--------------------------------------------------------|--------------------------------|
| **OpenAI**    | gpt-4o, gpt-4o-mini, gpt-4-turbo                      | Requires `OPENAI_API_KEY`      |
| **Anthropic** | claude-opus-4-5, claude-sonnet-4-5, claude-haiku-4-5  | Requires `ANTHROPIC_API_KEY`   |
| **Google**    | gemini-1.5-pro, gemini-1.5-flash                      | Requires `GOOGLE_API_KEY`      |
| **Ollama**    | llava, llava:13b, bakllava, moondream                 | Self-hosted at `OLLAMA_BASE_URL` |

API keys can be set globally in `backend/.env` (shared for all users) or overridden per-run in the Workspace UI (user-level, not stored server-side).

---

## Prompt Templates

| Template               | Description                               | Target length      |
|------------------------|-------------------------------------------|--------------------|
| **Alt Text (WCAG)**    | Concise, WCAG 2.1 compliant               | < 125 characters   |
| **Detailed Description** | Full prose for screen readers           | 2–5 sentences      |
| **Figure Caption**     | Academic / research document style        | 1–3 sentences      |
| **Social Media**       | Twitter / Instagram alt text              | < 1000 characters  |

---

## API Reference

```
POST   /auth/signup               Create account
POST   /auth/login                Get JWT token
GET    /auth/me                   Current user

POST   /files/upload              Upload image (multipart)
GET    /files/{id}                Get file metadata + presigned URL

POST   /generate/run              Create run, fan out to providers
GET    /generate/runs             List user's runs
PATCH  /generate/output/{id}/rate Rate output (1–5 stars)
GET    /generate/runs/{id}/export Download self-contained HTML

GET    /users/                    List all users (admin)
PATCH  /users/{id}                Update role/status (admin)
GET    /users/stats/overview      Platform stats (admin)
```

Interactive docs: http://localhost:8000/docs

---

## Self-Contained HTML Export

Every run can be exported as a single `.html` file with:
- The source image embedded as base64
- All outputs side-by-side with provider badges
- Latency, token count, and cost metadata
- Star ratings and notes
- Zero external dependencies — works fully offline

---

## Adding a New Provider

1. Add the provider to `LLMProvider` enum in `backend/models/db.py`
2. Add a `_call_<provider>` async function in `backend/services/llm_router.py`
3. Register it in `PROVIDER_CALLERS` dict
4. Add models to `PROVIDER_MODELS` in `frontend/types/index.ts`
5. Add color + label to `PROVIDER_COLORS` / `PROVIDER_LABELS`

---

## Adding a New Prompt Template

1. Add to `PROMPT_TEMPLATES` dict in `backend/services/llm_router.py`
2. Add to `TEMPLATES` array in `frontend/types/index.ts`

---

## Production Considerations

- Replace `JWT_SECRET` and `NEXTAUTH_SECRET` with strong random values
- Enable HTTPS and update CORS origins in `backend/main.py`
- Enable `MINIO_SECURE=true` and use a real S3 bucket
- Set `DEBUG=false` in backend
- Consider encrypting stored API keys (`UserAPIKey.encrypted_key`)
- Add rate limiting (e.g. `slowapi`) to the generate endpoint
- Set up Alembic auto-migrations in CI

---

## License

MIT
