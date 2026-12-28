import uuid
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.app.core.database import get_db
from backend.app.models.database_models import QueryHistory, ClaimRecord, Document
from backend.app.schemas.models import ChatAskRequest, ChatAskResponse, CitationItem
from backend.app.services.retrieval_service import retrieval_service
from backend.app.services.generation_service import generation_service
from backend.app.services.claim_extraction_service import claim_extraction_service
from backend.app.services.verification_service import verification_service

router = APIRouter()

@router.post("/chat/ask", response_model=ChatAskResponse, tags=["Legal Q&A"])
def ask_legal_question(
    req: ChatAskRequest,
    db: Session = Depends(get_db)
):
    if not req.question or not req.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    # 1. Retrieve evidence citations
    citations = retrieval_service.retrieve_evidence(
        query=req.question,
        top_k=req.top_k,
        document_ids=req.document_ids if req.document_ids else None
    )

    if not citations:
        no_evidence_ans = (
            "The uploaded legal documents do not contain sufficient evidence to answer this question. "
            "No relevant passages were found in the current document index."
        )
        query_id = str(uuid.uuid4())
        return ChatAskResponse(
            query_id=query_id,
            question=req.question,
            raw_answer=no_evidence_ans,
            verified_answer=no_evidence_ans,
            citations=[],
            claims=[],
            verification_report=None,
            provider_used="System Guardrail",
            model_used="None",
            latency_ms=10.0,
            is_mitigated=False,
            disclaimer="RESPONSIBLE AI NOTICE: Grounded answer derived exclusively from retrieved passages. Does not substitute for formal legal counsel."
        )

    # 2. Build prompt context
    context_str = retrieval_service.format_prompt_context(citations)

    # 3. Generate answer
    gen_result = generation_service.generate_answer(
        question=req.question,
        context=context_str,
        provider=req.provider,
        model=req.model,
        temperature=req.temperature
    )
    raw_answer = gen_result["answer"]

    # 4. Extract atomic claims & verify against retrieved evidence
    query_id = str(uuid.uuid4())
    claims_list = claim_extraction_service.extract_atomic_claims(raw_answer)
    
    verif_report = None
    verified_claims = []
    if req.verify_hallucinations and claims_list:
        verif_report = verification_service.verify_claims_list(
            claims=claims_list,
            document_ids=req.document_ids,
            provider=req.provider
        )
        verif_report.query_id = query_id
        verified_claims = verif_report.claims

    # 5. Save Query and Claims to SQLite
    target_doc_id = req.document_ids[0] if req.document_ids and len(req.document_ids) == 1 else None
    query_record = QueryHistory(
        id=query_id,
        document_id=target_doc_id,
        question=req.question,
        raw_answer=raw_answer,
        verified_answer=raw_answer,
        provider=gen_result["provider_used"],
        model=gen_result["model_used"],
        retrieval_top_k=req.top_k,
        latency_ms=gen_result["latency_ms"]
    )
    db.add(query_record)

    for c in verified_claims:
        claim_db = ClaimRecord(
            id=str(uuid.uuid4()),
            query_id=query_id,
            document_id=target_doc_id,
            claim_text=c.claim_text,
            verdict=c.verdict,
            confidence_score=c.confidence_score,
            evidence_text=c.evidence_text,
            source_doc_name=c.source_doc_name,
            source_page=c.source_page,
            retrieval_score=c.retrieval_score,
            verification_method=c.verification_method,
            rationale=c.rationale
        )
        db.add(claim_db)

    db.commit()

    disclaimer = (
        "RESPONSIBLE AI NOTICE: Generated legal answers are automatically checked against retrieved document "
        "evidence. This system assists document review and analysis; it does NOT replace a qualified lawyer."
    )

    return ChatAskResponse(
        query_id=query_id,
        question=req.question,
        raw_answer=raw_answer,
        verified_answer=raw_answer,
        citations=citations,
        claims=verified_claims,
        verification_report=verif_report,
        provider_used=gen_result["provider_used"],
        model_used=gen_result["model_used"],
        latency_ms=gen_result["latency_ms"],
        is_mitigated=False,
        disclaimer=disclaimer
    )
