from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime

# ==================== Document Schemas ====================
class DocumentChunkSchema(BaseModel):
    id: str
    chunk_index: int
    page_number: int
    text: str
    token_count: int
    char_start: int
    char_end: int

    class Config:
        from_attributes = True

class DocumentItemSchema(BaseModel):
    id: str
    filename: str
    original_name: str
    file_size_bytes: int
    page_count: int
    chunk_count: int
    doc_type: str
    is_scanned: bool
    ocr_needed: bool
    title: str
    parties: List[str] = []
    created_at: datetime

    class Config:
        from_attributes = True

class DocumentDetailSchema(DocumentItemSchema):
    extracted_metadata: Dict[str, Any] = {}
    chunks: List[DocumentChunkSchema] = []

    class Config:
        from_attributes = True

# ==================== Summarization Schemas ====================
class SummarizeRequest(BaseModel):
    document_id: str
    summary_type: str = Field(default="comprehensive", description="comprehensive, executive, or clauses")
    max_length: Optional[int] = 1000

class SectionSummary(BaseModel):
    section_title: str
    content: str
    page_reference: Optional[int] = None

class QuotationItem(BaseModel):
    quote: str
    page_number: int
    context: str

class SummarizeResponse(BaseModel):
    document_id: str
    title: str
    doc_type: str
    executive_summary: str
    detailed_sections: List[SectionSummary] = []
    key_facts_and_dates: List[str] = []
    parties_and_entities: List[str] = []
    legal_issues_identified: List[str] = []
    arguments_and_findings: List[str] = []
    important_clauses_and_deadlines: List[str] = []
    key_quotations: List[QuotationItem] = []
    disclaimer: str

# ==================== Verification & Claim Schemas ====================
class CitationItem(BaseModel):
    chunk_id: str
    document_id: str
    document_name: str
    page_number: int
    text_excerpt: str
    retrieval_score: float # Clearly separate retrieval similarity from truth probability

class ClaimVerificationItem(BaseModel):
    id: Optional[str] = None
    claim_text: str
    verdict: str = Field(..., description="SUPPORTED | CONTRADICTED | INSUFFICIENT_EVIDENCE | INCONCLUSIVE")
    confidence_score: float = Field(..., ge=0.0, le=1.0)
    evidence_text: str
    source_doc_name: str
    source_page: int
    retrieval_score: float
    verification_method: str = "nli_cross_entropy"
    rationale: str

class VerificationReportResponse(BaseModel):
    query_id: Optional[str] = None
    total_claims: int
    supported_count: int
    contradicted_count: int
    insufficient_evidence_count: int
    inconclusive_count: int
    hallucination_rate: float
    claims: List[ClaimVerificationItem]

# ==================== Chat / Q&A Schemas ====================
class ChatAskRequest(BaseModel):
    question: str
    document_ids: List[str] = []
    top_k: int = 5
    temperature: float = 0.2
    verify_hallucinations: bool = True
    provider: Optional[str] = None
    model: Optional[str] = None

class ChatAskResponse(BaseModel):
    query_id: str
    question: str
    raw_answer: str
    verified_answer: Optional[str] = None
    citations: List[CitationItem] = []
    claims: List[ClaimVerificationItem] = []
    verification_report: Optional[VerificationReportResponse] = None
    provider_used: str
    model_used: str
    latency_ms: float
    is_mitigated: bool = False
    disclaimer: str

# ==================== Mitigation Schemas ====================
class MitigateRequest(BaseModel):
    query_id: Optional[str] = None
    original_answer: str
    document_ids: List[str] = []
    claims: List[ClaimVerificationItem] = []

class MitigateResponse(BaseModel):
    query_id: Optional[str] = None
    original_answer: str
    mitigated_answer: str
    changes_summary: str
    removed_claims: List[str] = []
    revised_claims: List[str] = []
    reverified_report: VerificationReportResponse
    audit_trail: Dict[str, Any] = {}

# ==================== Review & Analysis Schemas ====================
class ReviewAnalyzeRequest(BaseModel):
    document_id: str
    focus_areas: List[str] = ["clauses", "obligations", "deadlines", "monetary", "inconsistencies"]

class ClauseAnalysisItem(BaseModel):
    clause_type: str # e.g. Indemnification, Governing Law, Termination
    clause_text: str
    page_number: int
    risk_level: str # Low, Medium, High Human Review Flag
    recommendation: str

class MonetaryItem(BaseModel):
    amount: str
    currency: str
    context: str
    page_number: int

class DeadlineItem(BaseModel):
    deadline_date: str
    obligation: str
    party_responsible: str
    page_number: int

class ReviewAnalyzeResponse(BaseModel):
    document_id: str
    title: str
    extracted_clauses: List[ClauseAnalysisItem] = []
    deadlines_and_obligations: List[DeadlineItem] = []
    monetary_amounts: List[MonetaryItem] = []
    inconsistencies_and_red_flags: List[str] = []
    missing_provisions: List[str] = []
    human_review_notice: str

# ==================== Evaluation Schemas ====================
class EvaluationRunRequest(BaseModel):
    dataset_name: Optional[str] = "Legal-Bench-Claims-v1"
    sample_size: Optional[int] = 30
    include_baseline_comparison: bool = True

class ModelComparisonMetrics(BaseModel):
    framework: str # "Baseline LLM (No RAG)", "Standard RAG", "Proposed Verified RAG + Mitigation"
    hallucination_rate: float
    precision: float
    recall: float
    f1_score: float
    accuracy: float
    faithfulness_score: float
    avg_latency_ms: float

class EvaluationRunResponse(BaseModel):
    experiment_id: str
    timestamp: datetime
    dataset_name: str
    total_evaluated_claims: int
    overall_accuracy: float
    precision_macro: float
    recall_macro: float
    f1_macro: float
    confusion_matrix: Dict[str, Dict[str, int]]
    comparison: List[ModelComparisonMetrics]
    sample_predictions: List[Dict[str, Any]]

# ==================== Settings Schemas ====================
class SettingsUpdateRequest(BaseModel):
    default_provider: str
    gemini_api_key: Optional[str] = None
    gemini_model: Optional[str] = None
    openai_api_key: Optional[str] = None
    openai_model: Optional[str] = None
    top_k: int = 5
    chunk_size: int = 800
    chunk_overlap: int = 150
    confidence_threshold: float = 0.65
    demo_mode: bool = True

class ProviderStatus(BaseModel):
    name: str
    configured: bool
    status: str # "healthy", "missing_key", "error"
    available_models: List[str]
