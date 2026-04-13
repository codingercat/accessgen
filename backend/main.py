from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from routers import auth, files, generate, users

@asynccontextmanager
async def lifespan(app: FastAPI):
    # DB schema is managed by Alembic migrations, not create_all.
    # Run: docker compose exec backend alembic upgrade head
    yield

app = FastAPI(title="AccessGen API",
    description="Multi-provider accessibility content generation",
    version="1.0.0", lifespan=lifespan)

app.add_middleware(CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

app.include_router(auth.router)
app.include_router(files.router)
app.include_router(generate.router)
app.include_router(users.router)

@app.get("/health")
async def health():
    return {"status": "ok", "service": "accessgen-api"}
