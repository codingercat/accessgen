from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from pydantic import BaseModel, EmailStr
from database import get_db
from models.db import User, UserRole
from middleware.auth import hash_password, verify_password, create_access_token, get_current_user

router = APIRouter(prefix="/auth", tags=["auth"])

class SignupRequest(BaseModel):
    email: EmailStr
    name: str
    password: str

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class UserOut(BaseModel):
    id: str
    email: str
    name: str
    role: str
    is_active: bool
    class Config:
        from_attributes = True

class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut

@router.post("/signup", response_model=TokenOut, status_code=201)
async def signup(body: SignupRequest, db: AsyncSession = Depends(get_db)):
    existing = await db.execute(select(User).where(User.email == body.email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Email already registered")
    count_result = await db.execute(select(func.count(User.id)))
    is_first = count_result.scalar() == 0
    user = User(
        email=body.email, name=body.name,
        hashed_password=hash_password(body.password),
        role=UserRole.ADMIN if is_first else UserRole.VIEWER,
    )
    db.add(user)
    await db.flush()
    token = create_access_token(str(user.id), user.role.value)
    return TokenOut(access_token=token, user=UserOut(id=str(user.id), email=user.email, name=user.name, role=user.role.value, is_active=user.is_active))

@router.post("/login", response_model=TokenOut)
async def login(body: LoginRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == body.email))
    user = result.scalar_one_or_none()
    if not user or not verify_password(body.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account deactivated")
    token = create_access_token(str(user.id), user.role.value)
    return TokenOut(access_token=token, user=UserOut(id=str(user.id), email=user.email, name=user.name, role=user.role.value, is_active=user.is_active))

@router.get("/me", response_model=UserOut)
async def me(current_user: User = Depends(get_current_user)):
    return UserOut(id=str(current_user.id), email=current_user.email, name=current_user.name, role=current_user.role.value, is_active=current_user.is_active)
