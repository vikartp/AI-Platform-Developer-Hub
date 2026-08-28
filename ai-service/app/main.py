import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import engine, Base
from app.routes.health import router as health_router
from app.routes.prompts import router as prompts_router

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Create database tables on startup."""
    logger.info("Creating database tables...")
    Base.metadata.create_all(bind=engine)
    logger.info("AI Service is ready.")
    yield
    logger.info("AI Service shutting down.")


app = FastAPI(
    title="AI Platform — AI Service",
    description="FastAPI service for LLM prompt execution, management, and evaluation.",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS — allow the frontend and other services
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routes
app.include_router(health_router)
app.include_router(prompts_router)
