from contextlib import asynccontextmanager
from datetime import datetime, date
from pathlib import Path

from typing import Optional
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger

from config import settings
from database.db import get_db, init_db
from database.models import ChatMessage, InstagramPost
from agents.orchestrator import route_and_respond
from agents.instagram_agent import generate_instagram_post, suggest_topics_based_on_news
from services.instagram_service import upload_image_to_instagram, get_instagram_account_info
from services.image_service import create_post_image
from services.pje_scraper import scrape_pje_publicacoes, resumir_publicacoes

# Ensure static dirs exist
Path("static/images").mkdir(parents=True, exist_ok=True)

scheduler = AsyncIOScheduler()


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    _setup_scheduler()
    scheduler.start()
    yield
    scheduler.shutdown()


def _setup_scheduler():
    """Configura o agendamento automático de posts."""
    try:
        trigger = CronTrigger.from_crontab(settings.post_schedule)
        scheduler.add_job(auto_create_and_post, trigger, id="auto_post", replace_existing=True)
    except Exception as e:
        print(f"Erro ao configurar scheduler: {e}")


async def auto_create_and_post():
    """Job automático: gera e publica um post no Instagram."""
    from database.db import AsyncSessionLocal
    async with AsyncSessionLocal() as db:
        try:
            topics = await suggest_topics_based_on_news()
            topic = topics[0] if topics else "Direito Previdenciário"
            post_data = await generate_instagram_post(topic=topic)

            post = InstagramPost(
                topic=post_data["topic"],
                caption=post_data["caption"] + "\n\n" + " ".join(post_data.get("hashtags", [])),
                status="pending",
            )
            db.add(post)
            await db.flush()

            image_path = create_post_image(post_data["topic"], post_data["image_text"], post.id)
            post.image_path = image_path

            result = await upload_image_to_instagram(image_path, post.caption)
            if result.get("success"):
                post.status = "published"
                post.instagram_post_id = result.get("post_id")
                post.published_at = datetime.utcnow()
            else:
                post.status = "failed"
                post.error_message = result.get("error", "Erro desconhecido")

            await db.commit()
        except Exception as e:
            print(f"Erro no auto_post: {e}")


app = FastAPI(title="Previdenciário Hub", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/static", StaticFiles(directory="static"), name="static")


# ─── Schemas ───────────────────────────────────────────────────────────────────

class ChatRequest(BaseModel):
    message: str


class ManualPostRequest(BaseModel):
    topic: Optional[str] = None


class UpdateScheduleRequest(BaseModel):
    cron: str


# ─── Chat ──────────────────────────────────────────────────────────────────────

@app.post("/api/chat")
async def chat(req: ChatRequest, db: AsyncSession = Depends(get_db)):
    if not settings.anthropic_api_key:
        raise HTTPException(400, "ANTHROPIC_API_KEY não configurada no .env")

    # Load recent history
    result = await db.execute(
        select(ChatMessage).order_by(desc(ChatMessage.created_at)).limit(20)
    )
    recent = list(reversed(result.scalars().all()))
    history = [{"role": m.role, "content": m.content} for m in recent]

    # Save user message
    user_msg = ChatMessage(role="user", content=req.message)
    db.add(user_msg)

    # Get response from orchestrator
    result_data = await route_and_respond(req.message, history)

    # Save assistant message
    assistant_msg = ChatMessage(
        role="assistant",
        content=result_data["response"],
        agent=result_data["agent"],
    )
    db.add(assistant_msg)
    await db.commit()

    return {
        "response": result_data["response"],
        "agent": result_data["agent"],
        "post_data": result_data.get("post_data"),
    }


@app.get("/api/chat/history")
async def get_history(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(ChatMessage).order_by(ChatMessage.created_at).limit(100)
    )
    messages = result.scalars().all()
    return [{"id": m.id, "role": m.role, "content": m.content, "agent": m.agent, "created_at": m.created_at} for m in messages]


# ─── Instagram ─────────────────────────────────────────────────────────────────

@app.get("/api/instagram/status")
async def instagram_status():
    info = await get_instagram_account_info()
    return info


@app.get("/api/instagram/posts")
async def list_posts(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(InstagramPost).order_by(desc(InstagramPost.created_at)).limit(50)
    )
    posts = result.scalars().all()
    return [
        {
            "id": p.id,
            "topic": p.topic,
            "caption": p.caption[:200] + "..." if len(p.caption) > 200 else p.caption,
            "status": p.status,
            "image_path": p.image_path,
            "instagram_post_id": p.instagram_post_id,
            "published_at": p.published_at,
            "created_at": p.created_at,
            "error_message": p.error_message,
        }
        for p in posts
    ]


@app.post("/api/instagram/generate")
async def generate_post(req: ManualPostRequest, db: AsyncSession = Depends(get_db)):
    if not settings.anthropic_api_key:
        raise HTTPException(400, "ANTHROPIC_API_KEY não configurada")

    post_data = await generate_instagram_post(topic=req.topic)

    post = InstagramPost(
        topic=post_data["topic"],
        caption=post_data["caption"] + "\n\n" + " ".join(post_data.get("hashtags", [])),
        status="draft",
    )
    db.add(post)
    await db.flush()

    image_path = create_post_image(post_data["topic"], post_data["image_text"], post.id)
    post.image_path = image_path
    await db.commit()

    return {
        "id": post.id,
        "topic": post.topic,
        "caption": post.caption,
        "image_text": post_data["image_text"],
        "hashtags": post_data.get("hashtags", []),
        "image_path": image_path,
        "why_relevant": post_data.get("why_relevant", ""),
    }


@app.post("/api/instagram/publish/{post_id}")
async def publish_post(post_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(InstagramPost).where(InstagramPost.id == post_id))
    post = result.scalar_one_or_none()
    if not post:
        raise HTTPException(404, "Post não encontrado")

    if not post.image_path:
        raise HTTPException(400, "Post sem imagem gerada")

    result = await upload_image_to_instagram(post.image_path, post.caption)
    if result.get("success"):
        post.status = "published"
        post.instagram_post_id = result.get("post_id")
        post.published_at = datetime.utcnow()
    else:
        post.status = "failed"
        post.error_message = result.get("error")

    await db.commit()
    return {"success": result.get("success", False), "error": result.get("error"), "post_id": result.get("post_id")}


@app.get("/api/instagram/topics")
async def get_topics():
    topics = await suggest_topics_based_on_news()
    return {"topics": topics}


# ─── Scheduler ────────────────────────────────────────────────────────────────

@app.get("/api/scheduler/status")
async def scheduler_status():
    jobs = scheduler.get_jobs()
    job = next((j for j in jobs if j.id == "auto_post"), None)
    return {
        "active": job is not None,
        "next_run": job.next_run_time.isoformat() if job and job.next_run_time else None,
        "schedule": settings.post_schedule,
    }


@app.post("/api/scheduler/update")
async def update_schedule(req: UpdateScheduleRequest):
    try:
        trigger = CronTrigger.from_crontab(req.cron)
        scheduler.reschedule_job("auto_post", trigger=trigger)
        return {"success": True, "schedule": req.cron}
    except Exception as e:
        raise HTTPException(400, str(e))


@app.post("/api/scheduler/run-now")
async def run_now():
    """Dispara o post automático imediatamente (para testes)."""
    await auto_create_and_post()
    return {"success": True, "message": "Post gerado e publicado"}


@app.get("/api/health")
async def health():
    return {
        "status": "ok",
        "anthropic_configured": bool(settings.anthropic_api_key),
        "instagram_configured": bool(settings.instagram_access_token and settings.instagram_account_id),
    }


# ─── PJE ──────────────────────────────────────────────────────────────────────

class PjeRequest(BaseModel):
    nome_advogado: str = "maicon lazier"
    data: Optional[str] = None  # formato YYYY-MM-DD, padrão = hoje


@app.post("/api/pje/publicacoes")
async def pje_publicacoes(req: PjeRequest):
    if not settings.anthropic_api_key:
        raise HTTPException(400, "ANTHROPIC_API_KEY não configurada")
    publicacoes = await scrape_pje_publicacoes(req.nome_advogado, req.data)
    resumo = await resumir_publicacoes(publicacoes)
    return {"data": req.data, "total": len(resumo), "publicacoes": resumo}


@app.get("/api/pje/hoje")
async def pje_hoje():
    if not settings.anthropic_api_key:
        raise HTTPException(400, "ANTHROPIC_API_KEY não configurada")
    publicacoes = await scrape_pje_publicacoes()
    resumo = await resumir_publicacoes(publicacoes)
    return {"data": date.today().isoformat(), "total": len(resumo), "publicacoes": resumo}
