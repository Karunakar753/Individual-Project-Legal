import uuid
from typing import List, Dict, Any, Optional
from datetime import datetime
from backend.app.schemas.models import (
    ClaimVerificationItem, 
    VerificationReportResponse, 
    MitigateResponse
)
from backend.app.services.claim_extraction_service import claim_extraction_service
from backend.app.services.verification_service import verification_service
from backend.app.services.embedding_service import embedding_service

class MitigationService:
    """
    Mitigates hallucinations by:
    1. Isolating contradicted & unsupported claims
    2. Correcting contradicted claims using verified source excerpts
    3. Pruning ungrounded claims lacking evidence
    4. Re-verifying the revised answer through the verification engine
    5. Constructing an audit trail and side-by-side comparison
    """

    def mitigate_answer(
        self,
        original_answer: str,
        claims: List[ClaimVerificationItem],
        document_ids: Optional[List[str]] = None,
        query_id: Optional[str] = None
    ) -> MitigateResponse:
        removed_claims: List[str] = []
        revised_claims: List[str] = []
        mitigated_sentences: List[str] = []

        for item in claims:
            if item.verdict == "SUPPORTED":
                mitigated_sentences.append(item.claim_text)
            elif item.verdict == "CONTRADICTED":
                # Correct claim with verified evidence
                first_evid_sentence = item.evidence_text.split('.')[0].strip()
                if first_evid_sentence:
                    correction = f"[Correction: {first_evid_sentence} (Ref: {item.source_doc_name}, p. {item.source_page})]"
                else:
                    correction = f"[Corrected per document p. {item.source_page}]"
                
                mitigated_sentences.append(correction)
                revised_claims.append(f"Revised '{item.claim_text[:80]}...' -> '{correction}'")
            elif item.verdict == "INSUFFICIENT_EVIDENCE":
                # Prune unsupported claim
                removed_claims.append(item.claim_text)
            else: # INCONCLUSIVE
                # Keep with cautionary caveat
                mitigated_sentences.append(f"{item.claim_text} [Subject to further verification]")

        # Compose mitigated answer
        if not mitigated_sentences:
            mitigated_text = (
                "Notice: The uploaded documents do not contain substantiated evidence to support the original claims. "
                "All unverified assertions have been removed in accordance with strict legal grounding guidelines."
            )
        else:
            mitigated_text = " ".join(mitigated_sentences)

        # Re-verify the mitigated answer
        new_atomic_claims = claim_extraction_service.extract_atomic_claims(mitigated_text)
        reverified_report = verification_service.verify_claims_list(
            claims=new_atomic_claims,
            document_ids=document_ids
        )

        changes_summary = (
            f"Pruned {len(removed_claims)} unsupported assertion(s). "
            f"Corrected {len(revised_claims)} contradicted statement(s) using source document citations. "
            f"Residual hallucination rate reduced from "
            f"{round(sum(1 for c in claims if c.verdict in ['CONTRADICTED', 'INSUFFICIENT_EVIDENCE']) / max(1, len(claims)), 2)} "
            f"to {reverified_report.hallucination_rate}."
        )

        audit_trail = {
            "timestamp": datetime.utcnow().isoformat(),
            "mitigation_id": str(uuid.uuid4()),
            "original_length": len(original_answer),
            "mitigated_length": len(mitigated_text),
            "claims_before": len(claims),
            "claims_after": len(new_atomic_claims),
            "removed_count": len(removed_claims),
            "revised_count": len(revised_claims),
            "human_review_required": True
        }

        return MitigateResponse(
            query_id=query_id or str(uuid.uuid4()),
            original_answer=original_answer,
            mitigated_answer=mitigated_text,
            changes_summary=changes_summary,
            removed_claims=removed_claims,
            revised_claims=revised_claims,
            reverified_report=reverified_report,
            audit_trail=audit_trail
        )

mitigation_service = MitigationService()
