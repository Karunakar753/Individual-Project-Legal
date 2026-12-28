import re
import json
import uuid
from abc import ABC, abstractmethod
from typing import List, Dict, Any, Optional
from backend.app.schemas.models import ClaimVerificationItem, VerificationReportResponse, CitationItem
from backend.app.services.embedding_service import embedding_service
from backend.app.core.config import settings

class BaseClaimVerifier(ABC):
    @abstractmethod
    def verify_claim(
        self, 
        claim: str, 
        evidence_citations: List[CitationItem]
    ) -> ClaimVerificationItem:
        pass


class HeuristicNLIVerifier(BaseClaimVerifier):
    """
    Local multi-stage entailment verifier operating without external API dependency.
    Evaluates:
    1. Entity & Named token alignment
    2. Numerical, date, and currency consistency (flags contradictions if numbers diverge)
    3. Negation & polarity divergence (e.g. "is liable" vs "not liable")
    4. Substantive overlap and lexical entailment
    """

    def verify_claim(
        self, 
        claim: str, 
        evidence_citations: List[CitationItem]
    ) -> ClaimVerificationItem:
        if not evidence_citations:
            return ClaimVerificationItem(
                id=str(uuid.uuid4()),
                claim_text=claim,
                verdict="INSUFFICIENT_EVIDENCE",
                confidence_score=0.85,
                evidence_text="No document excerpts retrieved for this claim.",
                source_doc_name="N/A",
                source_page=1,
                retrieval_score=0.0,
                verification_method="heuristic_nli",
                rationale="No relevant passages could be retrieved from the uploaded legal corpus."
            )

        best_citation = evidence_citations[0]
        evidence_text = best_citation.text_excerpt

        # 1. Check for numerical / date / monetary contradictions
        claim_nums = set(re.findall(r'\b(?:\$|€|£)?\d+(?:,\d+)*(?:\.\d+)?%?\b', claim))
        evid_nums = set(re.findall(r'\b(?:\$|€|£)?\d+(?:,\d+)*(?:\.\d+)?%?\b', evidence_text))

        # Check for direct numerical conflict (claim asserts number not in evidence while evidence has distinct numbers)
        num_contradiction = False
        if claim_nums and evid_nums:
            diff_nums = claim_nums - evid_nums
            if diff_nums and len(diff_nums) == len(claim_nums):
                num_contradiction = True

        # 2. Polarity / Negation mismatch
        negations = {"not", "never", "no", "neither", "nor", "void", "unenforceable", "prohibited"}
        claim_has_neg = any(w in claim.lower().split() for w in negations)
        evid_has_neg = any(w in evidence_text.lower().split() for w in negations)
        polarity_mismatch = (claim_has_neg != evid_has_neg)

        # 3. Content word overlap (excluding stopwords)
        stopwords = {
            "the", "a", "an", "is", "are", "was", "were", "to", "of", "and", "in", "that", "this", 
            "for", "with", "as", "by", "on", "at", "it", "from", "be", "or", "which", "shall"
        }
        claim_words = [w.lower() for w in re.findall(r'\b[a-zA-Z]{3,}\b', claim) if w.lower() not in stopwords]
        evid_words = set(w.lower() for w in re.findall(r'\b[a-zA-Z]{3,}\b', evidence_text))

        if not claim_words:
            return ClaimVerificationItem(
                id=str(uuid.uuid4()),
                claim_text=claim,
                verdict="INCONCLUSIVE",
                confidence_score=0.50,
                evidence_text=evidence_text[:200],
                source_doc_name=best_citation.document_name,
                source_page=best_citation.page_number,
                retrieval_score=best_citation.retrieval_score,
                verification_method="heuristic_nli",
                rationale="Claim did not contain sufficient semantic predicates for verification."
            )

        matched_words = [w for w in claim_words if w in evid_words]
        overlap_ratio = len(matched_words) / len(claim_words)

        # Verdict classification logic
        if num_contradiction and overlap_ratio > 0.4:
            verdict = "CONTRADICTED"
            confidence = round(min(0.92, 0.65 + (overlap_ratio * 0.3)), 3)
            rationale = (
                f"Contradiction identified: Claim states figures/dates {claim_nums} which diverge from the figures "
                f"{evid_nums} specified in the source document passage."
            )
        elif polarity_mismatch and overlap_ratio > 0.55:
            verdict = "CONTRADICTED"
            confidence = round(0.78, 3)
            rationale = "Contradiction identified: Polarity or negation mismatch between claim and document text."
        elif overlap_ratio >= 0.55 and best_citation.retrieval_score >= 0.30:
            verdict = "SUPPORTED"
            confidence = round(min(0.98, 0.60 + (overlap_ratio * 0.35)), 3)
            rationale = (
                f"Entailment verified: Key factual predicates ({len(matched_words)}/{len(claim_words)} terms) "
                f"are directly confirmed by the text on page {best_citation.page_number}."
            )
        elif overlap_ratio < 0.30 or best_citation.retrieval_score < 0.25:
            verdict = "INSUFFICIENT_EVIDENCE"
            confidence = round(0.75, 3)
            rationale = (
                f"Insufficient evidence: Uploaded document does not contain adequate evidence to substantiate the claim "
                f"(overlap ratio {overlap_ratio:.2f})."
            )
        else:
            verdict = "INCONCLUSIVE"
            confidence = round(0.52, 3)
            rationale = "Inconclusive: Evidence is ambiguous or partially entails the claim."

        return ClaimVerificationItem(
            id=str(uuid.uuid4()),
            claim_text=claim,
            verdict=verdict,
            confidence_score=confidence,
            evidence_text=evidence_text[:350],
            source_doc_name=best_citation.document_name,
            source_page=best_citation.page_number,
            retrieval_score=best_citation.retrieval_score,
            verification_method="heuristic_nli",
            rationale=rationale
        )


class LLMClaimVerifier(BaseClaimVerifier):
    """
    LLM-powered Natural Language Inference verifier using Gemini or OpenAI.
    Asks the model to act as a strict NLI evaluator and output JSON.
    """

    def __init__(self, provider: str = "gemini"):
        self.provider = provider
        self.heuristic_fallback = HeuristicNLIVerifier()

    def verify_claim(
        self, 
        claim: str, 
        evidence_citations: List[CitationItem]
    ) -> ClaimVerificationItem:
        if not evidence_citations:
            return self.heuristic_fallback.verify_claim(claim, evidence_citations)

        best_citation = evidence_citations[0]
        evidence = best_citation.text_excerpt

        prompt = f"""
You are a formal Legal NLI (Natural Language Inference) and Hallucination Verification engine.
Evaluate the following Claim against the provided Evidence Passage extracted from a legal document.

<evidence>
{evidence}
</evidence>

<claim>
{claim}
</claim>

Classify the relationship into EXACTLY ONE of the following:
- SUPPORTED: The evidence passage explicitly states or logically entails the claim.
- CONTRADICTED: The evidence passage contradicts, refutes, or directly conflicts with the claim (e.g. conflicting dates, amounts, parties, or obligations).
- INSUFFICIENT_EVIDENCE: The evidence passage lacks the necessary facts to either confirm or refute the claim.
- INCONCLUSIVE: The evidence is ambiguous or of uncertain relevance.

Return ONLY a valid JSON object matching this schema:
{{
  "verdict": "SUPPORTED" | "CONTRADICTED" | "INSUFFICIENT_EVIDENCE" | "INCONCLUSIVE",
  "confidence_score": 0.0 to 1.0,
  "rationale": "Clear concise explanation of why this verdict was assigned",
  "supporting_excerpt": "The exact sentence from the evidence passage, or empty string"
}}
"""
        try:
            if self.provider == "gemini" and settings.GEMINI_API_KEY:
                import google.generativeai as genai
                model = genai.GenerativeModel(settings.GEMINI_MODEL)
                res = model.generate_content(prompt, generation_config={"temperature": 0.0})
                res_text = res.text.strip()
            elif self.provider == "openai" and settings.OPENAI_API_KEY:
                from openai import OpenAI
                client = OpenAI(api_key=settings.OPENAI_API_KEY)
                res = client.chat.completions.create(
                    model=settings.OPENAI_MODEL,
                    messages=[{"role": "user", "content": prompt}],
                    temperature=0.0
                )
                res_text = res.choices[0].message.content.strip()
            else:
                return self.heuristic_fallback.verify_claim(claim, evidence_citations)

            # Parse JSON from response
            json_match = re.search(r'\{.*\}', res_text, re.DOTALL)
            if json_match:
                parsed = json.loads(json_match.group(0))
                verdict = parsed.get("verdict", "INCONCLUSIVE").upper()
                if verdict not in ["SUPPORTED", "CONTRADICTED", "INSUFFICIENT_EVIDENCE", "INCONCLUSIVE"]:
                    verdict = "INCONCLUSIVE"

                confidence = float(parsed.get("confidence_score", 0.70))
                confidence = max(0.0, min(1.0, confidence))
                rationale = parsed.get("rationale", "Verified by LLM NLI evaluator.")
                excerpt = parsed.get("supporting_excerpt") or evidence[:300]

                return ClaimVerificationItem(
                    id=str(uuid.uuid4()),
                    claim_text=claim,
                    verdict=verdict,
                    confidence_score=round(confidence, 3),
                    evidence_text=excerpt,
                    source_doc_name=best_citation.document_name,
                    source_page=best_citation.page_number,
                    retrieval_score=best_citation.retrieval_score,
                    verification_method=f"llm_{self.provider}",
                    rationale=rationale
                )
            else:
                return self.heuristic_fallback.verify_claim(claim, evidence_citations)

        except Exception as e:
            print(f"[LLMClaimVerifier] Error: {e}, falling back to Heuristic NLI")
            return self.heuristic_fallback.verify_claim(claim, evidence_citations)


class VerificationService:
    """
    Main verification orchestrator:
    Deconstructs text, retrieves claim-specific evidence, executes verification,
    and constructs comprehensive verification reports.
    """

    def __init__(self):
        self.heuristic_verifier = HeuristicNLIVerifier()
        self.gemini_verifier = LLMClaimVerifier("gemini")
        self.openai_verifier = LLMClaimVerifier("openai")

    def get_verifier(self, provider: Optional[str] = None) -> BaseClaimVerifier:
        if provider == "gemini" and settings.GEMINI_API_KEY:
            return self.gemini_verifier
        elif provider == "openai" and settings.OPENAI_API_KEY:
            return self.openai_verifier
        return self.heuristic_verifier

    def verify_claims_list(
        self,
        claims: List[str],
        document_ids: Optional[List[str]] = None,
        provider: Optional[str] = None
    ) -> VerificationReportResponse:
        verifier = self.get_verifier(provider)
        verified_items: List[ClaimVerificationItem] = []

        supported_cnt = 0
        contradicted_cnt = 0
        insufficient_cnt = 0
        inconclusive_cnt = 0

        for claim in claims:
            # Retrieve evidence specifically for this atomic claim
            evidence_citations = embedding_service.search(
                query=claim,
                top_k=3,
                document_ids=document_ids
            )
            citations_items = [
                CitationItem(
                    chunk_id=c["chunk_id"],
                    document_id=c["document_id"],
                    document_name=c["document_name"],
                    page_number=c["page_number"],
                    text_excerpt=c["text_excerpt"],
                    retrieval_score=c["retrieval_score"]
                )
                for c in evidence_citations
            ]

            result = verifier.verify_claim(claim, citations_items)
            verified_items.append(result)

            if result.verdict == "SUPPORTED":
                supported_cnt += 1
            elif result.verdict == "CONTRADICTED":
                contradicted_cnt += 1
            elif result.verdict == "INSUFFICIENT_EVIDENCE":
                insufficient_cnt += 1
            else:
                inconclusive_cnt += 1

        total = len(claims)
        # Hallucination rate = (contradicted + insufficient) / total
        hallucination_rate = round(((contradicted_cnt + insufficient_cnt) / total), 3) if total > 0 else 0.0

        return VerificationReportResponse(
            query_id=str(uuid.uuid4()),
            total_claims=total,
            supported_count=supported_cnt,
            contradicted_count=contradicted_cnt,
            insufficient_evidence_count=insufficient_cnt,
            inconclusive_count=inconclusive_cnt,
            hallucination_rate=hallucination_rate,
            claims=verified_items
        )

verification_service = VerificationService()
