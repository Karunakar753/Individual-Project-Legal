import re
from typing import List

class ClaimExtractionService:
    """
    Deconstructs generated legal answers into atomic factual claims.
    Filters conversational filler, bullet prefixes, and meta-commentary,
    yielding isolated, falsifiable factual statements for verification.
    """

    @staticmethod
    def extract_atomic_claims(text: str) -> List[str]:
        if not text or not text.strip():
            return []

        # Remove header/intro boilerplate lines
        cleaned_text = re.sub(r'^(?:Based on|According to|In accordance with|Here is a summary|As stated in)[^\n\.:]+[\n\.:]', '', text, flags=re.IGNORECASE)
        
        # Split by sentence terminators (. ! ?) while handling legal abbreviations like v., Inc., Ltd., Sec., No., para.
        raw_sentences = re.split(r'(?<!\bv)(?<!\bInc)(?<!\bLtd)(?<!\bSec)(?<!\bNo)(?<!\bpara)(?<!\bArt)(?<=[.!?])\s+', cleaned_text)
        
        claims: List[str] = []
        for s in raw_sentences:
            s_clean = s.strip()
            # Clean leading bullets, numbers, hyphens
            s_clean = re.sub(r'^\s*(?:[-*•]|\d+[\.\)])\s*', '', s_clean)

            # Skip questions, greetings, short fragments, or meta statements
            if len(s_clean) < 20:
                continue
            if s_clean.endswith('?'):
                continue
            if any(s_clean.lower().startswith(prefix) for prefix in [
                "please note", "for more information", "in summary", "in conclusion",
                "feel free to ask", "let me know"
            ]):
                continue

            # Check if sentence contains multiple coordinate clauses with semicolon or 'and further'
            sub_clauses = re.split(r';\s*|,\s*and further\s*|,\s*furthermore\s*', s_clean)
            for sc in sub_clauses:
                sc_clean = sc.strip()
                if len(sc_clean) >= 20:
                    claims.append(sc_clean)

        # Fallback if no sentences passed filter
        if not claims and len(text.strip()) > 15:
            claims.append(text.strip())

        return claims

claim_extraction_service = ClaimExtractionService()
