from fastapi import APIRouter
from backend.app.core.config import settings
from backend.app.schemas.models import SettingsUpdateRequest, ProviderStatus
from backend.app.services.generation_service import generation_service

router = APIRouter()

@router.get("/settings/providers", tags=["Settings"])
def get_provider_status():
    providers = [
        ProviderStatus(
            name="demo",
            configured=True,
            status="healthy",
            available_models=["Legal-RAG-Deterministic-v1"]
        ),
        ProviderStatus(
            name="gemini",
            configured=bool(settings.GEMINI_API_KEY),
            status="healthy" if settings.GEMINI_API_KEY else "missing_key",
            available_models=["gemini-1.5-pro", "gemini-1.5-flash", "gemini-1.0-pro"]
        ),
        ProviderStatus(
            name="openai",
            configured=bool(settings.OPENAI_API_KEY),
            status="healthy" if settings.OPENAI_API_KEY else "missing_key",
            available_models=["gpt-4o", "gpt-4o-mini", "gpt-3.5-turbo"]
        )
    ]

    return {
        "current_provider": settings.DEFAULT_PROVIDER,
        "demo_mode": settings.DEMO_MODE,
        "gemini_model": settings.GEMINI_MODEL,
        "openai_model": settings.OPENAI_MODEL,
        "top_k": settings.DEFAULT_TOP_K,
        "chunk_size": settings.DEFAULT_CHUNK_SIZE,
        "chunk_overlap": settings.DEFAULT_CHUNK_OVERLAP,
        "confidence_threshold": settings.VERIFICATION_CONFIDENCE_THRESHOLD,
        "providers": providers
    }

@router.post("/settings/update", tags=["Settings"])
def update_settings(req: SettingsUpdateRequest):
    settings.DEFAULT_PROVIDER = req.default_provider
    if req.gemini_api_key is not None and req.gemini_api_key.strip():
        settings.GEMINI_API_KEY = req.gemini_api_key.strip()
    if req.gemini_model:
        settings.GEMINI_MODEL = req.gemini_model
    if req.openai_api_key is not None and req.openai_api_key.strip():
        settings.OPENAI_API_KEY = req.openai_api_key.strip()
    if req.openai_model:
        settings.OPENAI_MODEL = req.openai_model

    settings.DEFAULT_TOP_K = req.top_k
    settings.DEFAULT_CHUNK_SIZE = req.chunk_size
    settings.DEFAULT_CHUNK_OVERLAP = req.chunk_overlap
    settings.VERIFICATION_CONFIDENCE_THRESHOLD = req.confidence_threshold
    settings.DEMO_MODE = req.demo_mode

    # Re-verify generation service provider credentials
    generation_service._check_providers()

    return {"message": "Settings updated successfully."}
