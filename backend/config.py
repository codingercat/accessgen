from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    APP_NAME: str = "AccessGen"
    DEBUG: bool = False
    DATABASE_URL: str = "postgresql+asyncpg://accessgen:accessgen_secret@localhost:5432/accessgen"
    JWT_SECRET: str = "change-me-in-production"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24
    MINIO_ENDPOINT: str = "localhost:9000"
    MINIO_ACCESS_KEY: str = "accessgen"
    MINIO_SECRET_KEY: str = "accessgen_secret"
    MINIO_BUCKET: str = "accessgen-files"
    MINIO_SECURE: bool = False
    OPENAI_API_KEY: Optional[str] = None
    ANTHROPIC_API_KEY: Optional[str] = None
    GOOGLE_API_KEY: Optional[str] = None
    OLLAMA_BASE_URL: str = "http://localhost:11434"
    class Config:
        env_file = ".env"
        case_sensitive = True

settings = Settings()
