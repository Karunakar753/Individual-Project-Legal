import re
from typing import List, Dict, Any
from backend.app.schemas.models import (
    ReviewAnalyzeResponse, 
    ClauseAnalysisItem, 
    DeadlineItem, 
    MonetaryItem
)

class LegalReviewService:
    """
    Automated Legal Document Review Service:
    Extracts key clauses, obligations, financial commitments, deadlines,
    and identifies internal inconsistencies and red flags with human review alerts.
    """

    @staticmethod
    def analyze_document(
        document_id: str,
        title: str,
        pages_content: List[Dict[str, Any]]
    ) -> ReviewAnalyzeResponse:
        full_text = " ".join([p["text"] for p in pages_content])
        
        extracted_clauses = LegalReviewService._extract_clauses(pages_content)
        deadlines = LegalReviewService._extract_deadlines(pages_content)
        monetary_items = LegalReviewService._extract_monetary(pages_content)
        inconsistencies = LegalReviewService._detect_inconsistencies(full_text, pages_content)
        missing_provisions = LegalReviewService._check_missing_provisions(full_text)

        human_notice = (
            "NOTICE TO COUNSEL: This automated review highlights clauses, obligations, and inconsistencies "
            "for human attorney inspection. It does not constitute legal counsel, nor does it make authoritative "
            "determinations regarding enforceability or jurisdictional validity under governing law."
        )

        return ReviewAnalyzeResponse(
            document_id=document_id,
            title=title,
            extracted_clauses=extracted_clauses,
            deadlines_and_obligations=deadlines,
            monetary_amounts=monetary_items,
            inconsistencies_and_red_flags=inconsistencies,
            missing_provisions=missing_provisions,
            human_review_notice=human_notice
        )

    @staticmethod
    def _extract_clauses(pages: List[Dict[str, Any]]) -> List[ClauseAnalysisItem]:
        clauses: List[ClauseAnalysisItem] = []
        clause_patterns = [
            ("Indemnification", r"(?:indemnif\w+|hold harmless|defend and hold)", "High Human Review Flag", "Check indemnity scope, exclusions for gross negligence, and reciprocal protection."),
            ("Governing Law & Jurisdiction", r"(?:governing law|jurisdiction|applicable law|construed in accordance with)", "Medium Flag", "Verify designated court forum and choice of state/national laws."),
            ("Limitation of Liability", r"(?:limitation of liability|consequential damages|aggregate liability|cap on liability)", "High Human Review Flag", "Examine mutual liability cap, exclusion carve-outs (IP, confidentiality)."),
            ("Termination Clause", r"(?:termination for cause|termination for convenience|written notice of termination)", "Medium Flag", "Review required cure periods (e.g. 30 days) and post-termination transition."),
            ("Confidentiality & Non-Disclosure", r"(?:confidential information|non-disclosure|proprietary data)", "Low Flag", "Verify definition of confidential materials and survival period (typically 3-5 years)."),
            ("Force Majeure", r"(?:force majeure|act of god|unforeseen circumstances)", "Low Flag", "Check notification triggers and termination rights if delay exceeds 60-90 days."),
            ("Dispute Resolution & Arbitration", r"(?:arbitration|dispute resolution|mediation|american arbitration association)", "Medium Flag", "Ensure arbitration rules, seat location, and cost allocation are clearly defined.")
        ]

        for page in pages:
            text = page["text"]
            p_num = page["page_number"]
            
            for c_type, pattern, risk, rec in clause_patterns:
                match = re.search(pattern, text, re.IGNORECASE)
                if match:
                    # Extract surrounding sentence or paragraph
                    start = max(0, match.start() - 60)
                    end = min(len(text), match.end() + 250)
                    snippet = text[start:end].replace('\n', ' ').strip()
                    
                    # Avoid duplicates
                    if not any(c.clause_type == c_type for c in clauses):
                        clauses.append(ClauseAnalysisItem(
                            clause_type=c_type,
                            clause_text=f"...{snippet}...",
                            page_number=p_num,
                            risk_level=risk,
                            recommendation=rec
                        ))

        return clauses

    @staticmethod
    def _extract_deadlines(pages: List[Dict[str, Any]]) -> List[DeadlineItem]:
        deadlines: List[DeadlineItem] = []
        pattern = re.search
        deadline_regex = r"(?:within\s+(\d+\s+(?:days|months|business days))|before\s+([A-Z][a-z]+\s+\d{1,2},\s*\d{4})|no later than\s+([^\.,;\n]+))"

        for page in pages:
            text = page["text"]
            p_num = page["page_number"]
            matches = re.finditer(deadline_regex, text, re.IGNORECASE)
            for m in matches:
                timeframe = m.group(1) or m.group(2) or m.group(3) or "Specified period"
                surrounding = text[max(0, m.start()-40):min(len(text), m.end()+80)].replace('\n', ' ').strip()
                
                # Deduce party
                party = "Obligated Party"
                if "client" in surrounding.lower() or "buyer" in surrounding.lower():
                    party = "Client / Buyer"
                elif "service provider" in surrounding.lower() or "vendor" in surrounding.lower() or "contractor" in surrounding.lower():
                    party = "Provider / Vendor"

                deadlines.append(DeadlineItem(
                    deadline_date=timeframe.strip(),
                    obligation=surrounding,
                    party_responsible=party,
                    page_number=p_num
                ))
                if len(deadlines) >= 8:
                    break
            if len(deadlines) >= 8:
                break

        return deadlines

    @staticmethod
    def _extract_monetary(pages: List[Dict[str, Any]]) -> List[MonetaryItem]:
        monetary: List[MonetaryItem] = []
        curr_regex = r"(\$|USD|EUR|GBP|Rs\.?|INR)\s*(\d{1,3}(?:,\d{3})*(?:\.\d{2})?|\d+(?:\.\d{2})?)"

        for page in pages:
            text = page["text"]
            p_num = page["page_number"]
            for m in re.finditer(curr_regex, text):
                currency = m.group(1)
                amount = m.group(2)
                context = text[max(0, m.start()-50):min(len(text), m.end()+70)].replace('\n', ' ').strip()
                
                if not any(item.amount == amount for item in monetary):
                    monetary.append(MonetaryItem(
                        amount=amount,
                        currency=currency,
                        context=context,
                        page_number=p_num
                    ))
                if len(monetary) >= 8:
                    break
            if len(monetary) >= 8:
                break

        return monetary

    @staticmethod
    def _detect_inconsistencies(full_text: str, pages: List[Dict[str, Any]]) -> List[str]:
        inconsistencies = []
        
        # Check notice periods
        notice_periods = set(re.findall(r'(\d+)\s+(?:days?|business days?)\s+(?:written\s+)?notice', full_text, re.IGNORECASE))
        if len(notice_periods) > 1:
            inconsistencies.append(
                f"Conflicting Notice Periods: Document specifies multiple divergent notice periods ({', '.join(notice_periods)} days). Verify whether cure, default, and convenience termination require separate timeframes."
            )

        # Check for uncalibrated liability vs indemnity conflict
        has_unlimited_indemnity = bool(re.search(r'indemnif.*without limitation', full_text, re.IGNORECASE))
        has_liability_cap = bool(re.search(r'aggregate liability.*shall not exceed', full_text, re.IGNORECASE))
        if has_unlimited_indemnity and has_liability_cap:
            inconsistencies.append(
                "Potential Clause Tension: Document includes both an aggregate liability cap and broad indemnification covenants without explicit cross-carveout clarification."
            )

        if not inconsistencies:
            inconsistencies.append("No blatant cross-clause timeline or numerical contradictions detected in primary provisions.")

        return inconsistencies

    @staticmethod
    def _check_missing_provisions(full_text: str) -> List[str]:
        missing = []
        standard_clauses = [
            ("Severability Clause", r"severability|partially invalid"),
            ("Entire Agreement (Merger Clause)", r"entire agreement|supersedes all prior"),
            ("Assignment Restriction", r"shall not assign|written consent to assign"),
            ("Data Privacy / Security Safeguards", r"gdpr|ccpa|personal data|security safeguards")
        ]

        for name, pattern in standard_clauses:
            if not re.search(pattern, full_text, re.IGNORECASE):
                missing.append(f"Missing {name}: Standard protective covenant not identified in document text.")

        return missing

legal_review_service = LegalReviewService()
