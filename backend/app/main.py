from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.analytics import router as analytics_router
from app.api.budgets import router as budgets_router
from app.api.categories import router as categories_router
from app.api.entries import router as entries_router
from app.api.goals import router as goals_router
from app.api.health import router as health_router
from app.core.config import get_frontend_origins
from app.repositories.finance import initialize_data_files


@asynccontextmanager
async def lifespan(_: FastAPI):
    initialize_data_files()
    yield

app = FastAPI(
    title="Amora — Controle Financeiro",
    description="API do sistema de controle financeiro pessoal Amora.",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=get_frontend_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router)
app.include_router(analytics_router)
app.include_router(categories_router)
app.include_router(entries_router)
app.include_router(budgets_router)
app.include_router(goals_router)
