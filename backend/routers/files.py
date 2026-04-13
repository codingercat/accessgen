from fastapi import APIRouter, Depends, UploadFile, File, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from database import get_db
from models.db import User, UploadedFile
from middleware.auth import require_tester_or_above, get_current_user
from services.storage import upload_file, get_presigned_url, ensure_bucket

router = APIRouter(prefix="/files", tags=["files"])
ALLOWED_TYPES = {"image/jpeg","image/png","image/webp","image/gif","image/bmp","image/tiff"}
MAX_SIZE_MB = 20

class FileOut(BaseModel):
    id: str
    filename: str
    original_filename: str
    content_type: str
    size_bytes: int
    url: str

@router.post("/upload", response_model=FileOut, status_code=201)
async def upload(
    file: UploadFile = File(...),
    current_user: User = Depends(require_tester_or_above),
    db: AsyncSession = Depends(get_db),
):
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=415, detail=f"Unsupported file type '{file.content_type}'")
    content = await file.read()
    if len(content) / (1024*1024) > MAX_SIZE_MB:
        raise HTTPException(status_code=413, detail=f"File exceeds {MAX_SIZE_MB}MB limit")
    ensure_bucket()
    key = upload_file(content, file.content_type, file.filename)
    db_file = UploadedFile(user_id=current_user.id, filename=key.split("/")[-1],
        original_filename=file.filename, content_type=file.content_type,
        size_bytes=len(content), storage_key=key)
    db.add(db_file)
    await db.flush()
    return FileOut(id=str(db_file.id), filename=db_file.filename,
        original_filename=db_file.original_filename, content_type=db_file.content_type,
        size_bytes=db_file.size_bytes, url=get_presigned_url(key))

@router.get("/{file_id}", response_model=FileOut)
async def get_file(file_id: str, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(UploadedFile).where(UploadedFile.id == file_id))
    f = result.scalar_one_or_none()
    if not f:
        raise HTTPException(status_code=404, detail="File not found")
    return FileOut(id=str(f.id), filename=f.filename, original_filename=f.original_filename,
        content_type=f.content_type, size_bytes=f.size_bytes, url=get_presigned_url(f.storage_key))
