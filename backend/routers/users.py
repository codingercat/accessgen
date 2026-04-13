from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from pydantic import BaseModel
from typing import Optional
from database import get_db
from models.db import User, UserRole, Run, RunOutput
from middleware.auth import require_admin, get_current_user

router = APIRouter(prefix="/users", tags=["users"])

class UserOut(BaseModel):
    id: str; email: str; name: str; role: str; is_active: bool

class UpdateRoleBody(BaseModel):
    role: UserRole
    is_active: Optional[bool] = None

@router.get("/", response_model=list[UserOut], dependencies=[Depends(require_admin)])
async def list_users(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).order_by(User.created_at))
    return [UserOut(id=str(u.id), email=u.email, name=u.name, role=u.role.value, is_active=u.is_active)
            for u in result.scalars().all()]

@router.patch("/{user_id}", response_model=UserOut, dependencies=[Depends(require_admin)])
async def update_user(user_id: str, body: UpdateRoleBody, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.role = body.role
    if body.is_active is not None:
        user.is_active = body.is_active
    await db.commit()
    return UserOut(id=str(user.id), email=user.email, name=user.name, role=user.role.value, is_active=user.is_active)

@router.get("/stats/overview", dependencies=[Depends(require_admin)])
async def stats_overview(db: AsyncSession = Depends(get_db)):
    users = await db.execute(select(func.count(User.id)))
    runs = await db.execute(select(func.count(Run.id)))
    outputs = await db.execute(select(func.count(RunOutput.id)))
    return {"total_users": users.scalar(), "total_runs": runs.scalar(), "total_outputs": outputs.scalar()}
