import uuid
from typing import List, Optional
from pydantic import BaseModel, Field
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.app.core.database import get_db
from backend.app.models.database_models import MitigationRecord, QueryHistory
from backend.app.schemas.models import (
    ClaimVerificationItem, 
    VerificationReportResponse, 
    MitigateRequest, 
    MitigateResponse
)
from backend.app.services.claim_extraction_service import claim_extraction_service
from backend.app.services.verification_service import verification_service
from backend.app.services.mitigation_service import mitigation_service

router = APIRouter()

class VerifyTextRequest(BaseModel):
    text: str
    document_ids: Optional[List[str]] = []
    provider: Optional[str] = None

@router.post("/hallucination/verify", response_model=VerificationReportResponse, tags=["Hallucination Detection"])
def verify_text_or_claims(
    req: VerifyTextRequest,
    db: Session = Depends(get_db)
):
    if not req.text or not req.text.strip():
        raise HTTPException(status_code=400, detail="Text cannot be empty.")

    claims = claim_extraction_service.extract_atomic_claims(req.text)
    if not claims:
        return VerificationReportResponse(
            query_id=str(uuid.uuid4()),
            total_claims=0,
            supported_count=0,
            contradicted_count=0,
            insufficient_evidence_count=0,
            inconclusive_count=0,
            hallucination_rate=0.0,
            claims=[]
        )

    report = verification_service.verify_claims_list(
        claims=claims,
        document_ids=req.document_ids if req.document_ids else None,
        provider=req.provider
    )
    return report

@router.post("/hallucination/mitigate", response_model=MitigateResponse, tags=["Hallucination Mitigation"])
def mitigate_hallucinations(
    req: MitigateRequest,
    db: Session = Depends(get_db)
):
    if not req.original_answer or not req.original_answer.strip():
        raise HTTPException(status_code=400, detail="Original answer is required for mitigation.")

    claims = req.claims
    # If claims not provided, extract and verify first
    if not claims:
        extracted = claim_extraction_service.extract_atomic_claims(req.original_answer)
        report = verification_service.verify_claims_list(
            claims=extracted,
            document_ids=req.document_ids
        )
        claims = report.claims

    mitigation_res = mitigation_service.mitigate_answer(
        original_answer=req.original_answer,
        claims=claims,
        document_ids=req.document_ids,
        query_id=req.query_id
    )

    # If query_id exists in DB, update QueryHistory and store MitigationRecord
    if req.query_id:
        query_rec = db.query(QueryHistory).filter(QueryHistory.id == req.query_id).first()
        if query_rec:
            query_rec.verified_answer = mitigation_res.mitigated_answer
            
            mit_db = MitigationRecord(
                id=str(uuid.uuid4()),
                query_id=req.query_id,
                original_answer=req.original_answer,
                mitigated_answer=mitigation_res.mitigated_answer,
                changes_summary=mitigation_res.changes_summary,
                removed_claims_count=len(mitigation_res.removed_claims),
                revised_claims_count=len(mitigation_res.revised_claims)
            )
            db.add(mit_db)
            db.commit()

    return mitigation_res
