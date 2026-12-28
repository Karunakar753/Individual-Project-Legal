import os
import re
from typing import Dict, Any, List, Tuple
import pymupdf

class PDFService:
    """
    Handles PDF text extraction, metadata parsing, page number preservation,
    and detection of scanned documents requiring OCR.
    """

    @staticmethod
    def extract_text_and_metadata(file_path: str) -> Dict[str, Any]:
        if not os.path.exists(file_path):
            raise FileNotFoundError(f"File not found: {file_path}")

        doc = pymupdf.open(file_path)
        page_count = len(doc)
        pages_content: List[Dict[str, Any]] = []
        total_extracted_chars = 0

        for page_idx in range(page_count):
            page = doc[page_idx]
            page_text = page.get_text("text").strip()
            char_count = len(page_text)
            total_extracted_chars += char_count

            pages_content.append({
                "page_number": page_idx + 1,  # 1-indexed for human readability
                "text": page_text,
                "char_count": char_count,
            })

        avg_chars_per_page = (total_extracted_chars / page_count) if page_count > 0 else 0
        is_scanned = (avg_chars_per_page < 60 and page_count > 0)
        ocr_needed = is_scanned

        # Extract basic PDF metadata
        raw_meta = doc.metadata or {}
        doc_title = raw_meta.get("title") or os.path.basename(file_path)

        # Detect document type and legal parties from text
        full_text = " ".join([p["text"] for p in pages_content])
        doc_type = PDFService._classify_document_type(full_text)
        parties = PDFService._extract_parties(full_text)

        doc.close()

        return {
            "page_count": page_count,
            "total_chars": total_extracted_chars,
            "is_scanned": is_scanned,
            "ocr_needed": ocr_needed,
            "doc_type": doc_type,
            "title": doc_title,
            "parties": parties,
            "pages": pages_content,
            "raw_metadata": raw_meta
        }

    @staticmethod
    def _classify_document_type(text: str) -> str:
        text_lower = text.lower()
        if any(term in text_lower for term in [
            "supreme court", "high court", "district court", "plaintiff", "defendant", 
            "appellant", "respondent", "judgment", "order of the court", "petition"
        ]):
            return "judgment"
        elif any(term in text_lower for term in [
            "this agreement", "by and between", "whereas", "terms and conditions", 
            "non-disclosure", "master service", "indemnification", "contract"
        ]):
            return "contract"
        elif any(term in text_lower for term in [
            "legal notice", "notice of demand", "demand for cure", "statutory notice"
        ]):
            return "notice"
        return "general_legal"

    @staticmethod
    def _extract_parties(text: str) -> List[str]:
        parties = set()

        # Regex for "Between [Party A] and [Party B]"
        between_match = re.search(r"between\s+([A-Z0-9\s,\.\(\)]+?)\s+and\s+([A-Z0-9\s,\.\(\)]+?)(?:,|\.|\n|whereas)", text, re.IGNORECASE)
        if between_match:
            p1 = between_match.group(1).strip()[:100]
            p2 = between_match.group(2).strip()[:100]
            if len(p1) > 3: parties.add(p1)
            if len(p2) > 3: parties.add(p2)

        # Regex for Appellant / Respondent or Plaintiff / Defendant
        appellant_match = re.search(r"(?:appellant|plaintiff):\s*([^\n\r,]+)", text, re.IGNORECASE)
        if appellant_match:
            parties.add(appellant_match.group(1).strip())

        respondent_match = re.search(r"(?:respondent|defendant):\s*([^\n\r,]+)", text, re.IGNORECASE)
        if respondent_match:
            parties.add(respondent_match.group(1).strip())

        # If none found, look for Company Names
        if not parties:
            co_matches = re.findall(r"\b([A-Z][a-zA-Z0-9\s&]{2,40}\s(?:Inc|Corp|LLC|Ltd|Limited|Corporation|Pvt))\b", text)
            for m in co_matches[:3]:
                parties.add(m.strip())

        return list(parties)[:4]
