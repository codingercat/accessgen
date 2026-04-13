import base64
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import HTMLResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from pydantic import BaseModel
from typing import Optional
from database import get_db
from models.db import User, Run, RunOutput, RunFile, UploadedFile, RunStatus, LLMProvider
from middleware.auth import require_tester_or_above, get_current_user
from services.llm_router import run_parallel, PROMPT_TEMPLATES
from services.storage import download_file
from services.export import generate_export_html

router = APIRouter(prefix="/generate", tags=["generate"])

class ProviderConfig(BaseModel):
    provider: str
    model: str
    api_key: Optional[str] = None

class RunRequest(BaseModel):
    file_id: str
    title: Optional[str] = None
    template: str = "alt_text"
    custom_instructions: Optional[str] = None
    providers: list[ProviderConfig]

class OutputOut(BaseModel):
    id: str
    provider: str
    model: str
    output_text: Optional[str]
    latency_ms: Optional[float]
    tokens_used: Optional[int]
    cost_usd: Optional[float]
    status: str
    error_message: Optional[str]
    rating: Optional[int]
    notes: Optional[str]

class RunOut(BaseModel):
    id: str
    title: Optional[str]
    template: str
    status: str
    created_at: str
    outputs: list[OutputOut]

@router.post("/run", response_model=RunOut)
async def create_run(body: RunRequest, current_user: User = Depends(require_tester_or_above), db: AsyncSession = Depends(get_db)):
    if body.template not in PROMPT_TEMPLATES:
        raise HTTPException(status_code=400, detail=f"Unknown template '{body.template}'")
    if not body.providers:
        raise HTTPException(status_code=400, detail="At least one provider required")
    result = await db.execute(select(UploadedFile).where(UploadedFile.id == body.file_id))
    db_file = result.scalar_one_or_none()
    if not db_file:
        raise HTTPException(status_code=404, detail="File not found")
    run = Run(user_id=current_user.id, title=body.title, prompt_template=body.template,
              custom_instructions=body.custom_instructions, status=RunStatus.RUNNING,
              providers_requested=[p.dict() for p in body.providers])
    db.add(run)
    await db.flush()
    db.add(RunFile(run_id=run.id, file_id=db_file.id))
    output_rows = {}
    for p in body.providers:
        out = RunOutput(run_id=run.id, provider=LLMProvider(p.provider), model=p.model, status=RunStatus.RUNNING)
        db.add(out)
        await db.flush()
        output_rows[f"{p.provider}:{p.model}"] = out
    await db.commit()
    image_bytes = download_file(db_file.storage_key)
    image_b64 = base64.b64encode(image_bytes).decode()
    results = await run_parallel(image_b64=image_b64, mime_type=db_file.content_type,
        template_key=body.template, providers=[p.dict() for p in body.providers],
        custom_instructions=body.custom_instructions)
    all_ok = True
    for r in results:
        row = output_rows.get(f"{r.provider}:{r.model}")
        if row:
            row.output_text = r.text
            row.latency_ms = r.latency_ms
            row.tokens_used = r.tokens_used
            row.cost_usd = r.cost_usd
            row.status = RunStatus.COMPLETED if r.success else RunStatus.FAILED
            row.error_message = r.error
            if not r.success:
                all_ok = False
    run.status = RunStatus.COMPLETED if all_ok else RunStatus.FAILED
    run.completed_at = datetime.now(timezone.utc)
    await db.commit()
    return RunOut(id=str(run.id), title=run.title, template=run.prompt_template,
        status=run.status.value, created_at=run.created_at.isoformat(),
        outputs=[OutputOut(id=str(v.id), provider=v.provider.value, model=v.model,
            output_text=v.output_text, latency_ms=v.latency_ms, tokens_used=v.tokens_used,
            cost_usd=v.cost_usd, status=v.status.value, error_message=v.error_message,
            rating=v.rating, notes=v.notes) for v in output_rows.values()])

@router.get("/runs", response_model=list[RunOut])
async def list_runs(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Run).where(Run.user_id == current_user.id)
        .options(selectinload(Run.outputs)).order_by(Run.created_at.desc()).limit(50))
    return [RunOut(id=str(r.id), title=r.title, template=r.prompt_template, status=r.status.value,
        created_at=r.created_at.isoformat(),
        outputs=[OutputOut(id=str(o.id), provider=o.provider.value, model=o.model,
            output_text=o.output_text, latency_ms=o.latency_ms, tokens_used=o.tokens_used,
            cost_usd=o.cost_usd, status=o.status.value, error_message=o.error_message,
            rating=o.rating, notes=o.notes) for o in r.outputs])
        for r in result.scalars().all()]

class RatingBody(BaseModel):
    rating: int
    notes: Optional[str] = None

@router.patch("/output/{output_id}/rate")
async def rate_output(output_id: str, body: RatingBody, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    if body.rating not in range(1, 6):
        raise HTTPException(status_code=400, detail="Rating must be 1-5")
    result = await db.execute(select(RunOutput).where(RunOutput.id == output_id))
    o = result.scalar_one_or_none()
    if not o:
        raise HTTPException(status_code=404, detail="Output not found")
    o.rating = body.rating
    o.notes = body.notes
    await db.commit()
    return {"ok": True}

@router.get("/runs/{run_id}/export", response_class=HTMLResponse)
async def export_run(run_id: str, current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Run).where(Run.id == run_id)
        .options(selectinload(Run.outputs), selectinload(Run.files)))
    run = result.scalar_one_or_none()
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")
    image_bytes, mime_type = None, "image/png"
    if run.files:
        res2 = await db.execute(select(UploadedFile).where(UploadedFile.id == run.files[0].file_id))
        f = res2.scalar_one_or_none()
        if f:
            mime_type = f.content_type
            image_bytes = download_file(f.storage_key)
    html = generate_export_html(run=run, outputs=run.outputs, image_bytes=image_bytes,
        mime_type=mime_type, username=current_user.name)
    return HTMLResponse(content=html,
        headers={"Content-Disposition": f'attachment; filename="accessgen-{str(run.id)[:8]}.html"'})
