from fastapi import APIRouter
from backend.app.core.config import settings
from backend.app.services.embedding_service import embedding_service

router = APIRouter()

@router.get("/health", tags=["System"])
def get_health():
    chroma_stats = embedding_service.get_stats()
    return {
        "status": "healthy",
        "project": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "active_provider": settings.DEFAULT_PROVIDER,
        "demo_mode": settings.DEMO_MODE,
        "vector_store": chroma_stats
    }
