import os
from pathlib import Path


def get_frontend_origins() -> list[str]:
    configured_origins = os.getenv(
        "FRONTEND_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    )
    return [
        origin.strip()
        for origin in configured_origins.split(",")
        if origin.strip()
    ]


PROJECT_ROOT = Path(__file__).resolve().parents[2]
DATA_DIRECTORY = Path(os.getenv("DATA_DIR", PROJECT_ROOT / "dados"))
