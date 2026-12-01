from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter(prefix="/api", tags=["Saúde"])


class HealthResponse(BaseModel):
    status: str
    message: str


@router.get("/health", response_model=HealthResponse, summary="Verificar a API")
def get_health() -> HealthResponse:
    return HealthResponse(status="ok", message="API disponível")
