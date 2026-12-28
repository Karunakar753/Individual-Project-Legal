import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, Float, Boolean, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from backend.app.core.database import Base

class Document(Base):
    __tablename__ = "documents"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    filename = Column(String(255), nullable=False)
    original_name = Column(String(255), nullable=False)
    file_path = Column(String(500), nullable=False)
    file_size_bytes = Column(Integer, default=0)
    page_count = Column(Integer, default=0)
    chunk_count = Column(Integer, default=0)
    doc_type = Column(String(50), default="contract") # contract, judgment, notice, other
    is_scanned = Column(Boolean, default=False)
    ocr_needed = Column(Boolean, default=False)
    title = Column(String(255), default="Untitled Legal Document")
    parties = Column(Text, default="[]") # JSON list of identified parties
    extracted_metadata = Column(Text, default="{}") # JSON metadata
    created_at = Column(DateTime, default=datetime.utcnow)

    chunks = relationship("DocumentChunk", back_populates="document", cascade="all, delete-orphan")
    queries = relationship("QueryHistory", back_populates="document", cascade="all, delete-orphan")

class DocumentChunk(Base):
    __tablename__ = "document_chunks"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    document_id = Column(String(36), ForeignKey("documents.id", ondelete="CASCADE"), nullable=False)
    chunk_index = Column(Integer, nullable=False)
    page_number = Column(Integer, nullable=False)
    text = Column(Text, nullable=False)
    token_count = Column(Integer, default=0)
    char_start = Column(Integer, default=0)
    char_end = Column(Integer, default=0)

    document = relationship("Document", back_populates="chunks")

class QueryHistory(Base):
    __tablename__ = "query_history"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    document_id = Column(String(36), ForeignKey("documents.id", ondelete="CASCADE"), nullable=True)
    question = Column(Text, nullable=False)
    raw_answer = Column(Text, nullable=False)
    verified_answer = Column(Text, nullable=True)
    provider = Column(String(50), default="demo")
    model = Column(String(50), default="default")
    retrieval_top_k = Column(Integer, default=5)
    latency_ms = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow)

    document = relationship("Document", back_populates="queries")
    claims = relationship("ClaimRecord", back_populates="query", cascade="all, delete-orphan")
    mitigations = relationship("MitigationRecord", back_populates="query", cascade="all, delete-orphan")

class ClaimRecord(Base):
    __tablename__ = "claim_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    query_id = Column(String(36), ForeignKey("query_history.id", ondelete="CASCADE"), nullable=True)
    document_id = Column(String(36), nullable=True)
    claim_text = Column(Text, nullable=False)
    verdict = Column(String(30), nullable=False) # SUPPORTED, CONTRADICTED, INSUFFICIENT_EVIDENCE, INCONCLUSIVE
    confidence_score = Column(Float, default=0.0)
    evidence_text = Column(Text, default="")
    source_doc_name = Column(String(255), default="")
    source_page = Column(Integer, default=1)
    retrieval_score = Column(Float, default=0.0) # Distinct similarity score
    verification_method = Column(String(50), default="nli_entailment")
    rationale = Column(Text, default="")
    created_at = Column(DateTime, default=datetime.utcnow)

    query = relationship("QueryHistory", back_populates="claims")

class MitigationRecord(Base):
    __tablename__ = "mitigation_records"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    query_id = Column(String(36), ForeignKey("query_history.id", ondelete="CASCADE"), nullable=False)
    original_answer = Column(Text, nullable=False)
    mitigated_answer = Column(Text, nullable=False)
    changes_summary = Column(Text, default="")
    removed_claims_count = Column(Integer, default=0)
    revised_claims_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)

    query = relationship("QueryHistory", back_populates="mitigations")

class EvaluationResult(Base):
    __tablename__ = "evaluation_results"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    experiment_name = Column(String(100), nullable=False)
    dataset_name = Column(String(100), default="Legal-Bench-Claims-v1")
    total_claims = Column(Integer, default=0)
    precision = Column(Float, default=0.0)
    recall = Column(Float, default=0.0)
    f1_score = Column(Float, default=0.0)
    accuracy = Column(Float, default=0.0)
    confusion_matrix_json = Column(Text, default="{}")
    faithfulness_score = Column(Float, default=0.0)
    retrieval_recall_k = Column(Float, default=0.0)
    comparison_data_json = Column(Text, default="{}")
    created_at = Column(DateTime, default=datetime.utcnow)
