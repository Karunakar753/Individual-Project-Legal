from typing import Generator
from sqlalchemy.orm import Session
from backend.app.core.database import SessionLocal
from backend.app.services.embedding_service import embedding_service, EmbeddingService
from backend.app.services.retrieval_service import retrieval_service, RetrievalService
from backend.app.services.generation_service import generation_service, GenerationService
from backend.app.services.verification_service import verification_service, VerificationService
from backend.app.services.mitigation_service import mitigation_service, MitigationService

def get_db_session() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def get_embedding_service() -> EmbeddingService:
    return embedding_service

def get_retrieval_service() -> RetrievalService:
    return retrieval_service

def get_generation_service() -> GenerationService:
    return generation_service

def get_verification_service() -> VerificationService:
    return verification_service

def get_mitigation_service() -> MitigationService:
    return mitigation_service
