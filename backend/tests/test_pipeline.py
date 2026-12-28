import sys
import os
import io
import pytest
from fastapi.testclient import TestClient

# Ensure workspace root is in Python path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))

from backend.app.main import app
from backend.app.core.config import settings
from backend.app.services.pdf_service import PDFService
from backend.app.services.chunking_service import ChunkingService
from backend.app.services.embedding_service import embedding_service
from backend.app.services.retrieval_service import retrieval_service
from backend.app.services.generation_service import generation_service
from backend.app.services.claim_extraction_service import claim_extraction_service
from backend.app.services.verification_service import verification_service
from backend.app.services.mitigation_service import mitigation_service
from backend.app.services.evaluation_service import evaluation_service
from backend.app.services.seed_service import generate_synthetic_pdf
from backend.app.schemas.models import CitationItem, ClaimVerificationItem

client = TestClient(app)


# 1. Health Check & Provider Status
def test_health_and_providers():
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "vector_store" in data

    prov_res = client.get("/api/settings/providers")
    assert prov_res.status_code == 200
    assert "providers" in prov_res.json()


# 2. PDF Extraction & Scanned PDF Detection
def test_pdf_extraction_and_scanned_detection(tmp_path):
    # Normal text PDF
    normal_pdf_path = str(tmp_path / "test_normal.pdf")
    generate_synthetic_pdf(
        normal_pdf_path,
        "Synthetic Test Contract",
        [
            ["This is page 1 of a commercial contract between Acme Corp and Beta LLC. The fee is $10,000."],
            ["This is page 2. Section 9: Termination requires 30 days written notice."]
        ]
    )
    extracted = PDFService.extract_text_and_metadata(normal_pdf_path)
    assert extracted["page_count"] == 2
    assert extracted["is_scanned"] is False
    assert extracted["pages"][0]["page_number"] == 1
    assert extracted["pages"][1]["page_number"] == 2
    assert "Acme Corp" in extracted["pages"][0]["text"]

    # Scanned / near-empty PDF detection (< 60 chars per page)
    scanned_pdf_path = str(tmp_path / "test_scanned.pdf")
    generate_synthetic_pdf(scanned_pdf_path, "Scan", [[""]])
    scanned_meta = PDFService.extract_text_and_metadata(scanned_pdf_path)
    assert scanned_meta["is_scanned"] is True
    assert scanned_meta["ocr_needed"] is True


# 3. Text Chunking & Page Number Preservation
def test_text_chunking_preserves_page_numbers():
    pages = [
        {"page_number": 1, "text": "Page one text. This is a court judgment preamble with specific recitals."},
        {"page_number": 2, "text": "Page two text. Section 5: The appellant company is not liable for penalty."}
    ]
    chunks = ChunkingService.chunk_pages(pages, chunk_size=100, chunk_overlap=20)
    assert len(chunks) >= 2
    assert chunks[0]["page_number"] == 1
    assert chunks[-1]["page_number"] == 2


# 4. Embedding, Retrieval & Vector Cleanup
def test_embedding_retrieval_and_cleanup():
    test_doc_id = "test_doc_cleanup_999"
    test_chunks = [
        {"chunk_index": 0, "page_number": 1, "text": "Either party may terminate the contract with thirty days notice.", "token_count": 10, "char_start": 0, "char_end": 68},
        {"chunk_index": 1, "page_number": 2, "text": "The total annual fee is fifty thousand dollars.", "token_count": 8, "char_start": 0, "char_end": 47}
    ]
    added = embedding_service.add_chunks(test_doc_id, "TestContract.pdf", test_chunks)
    assert added == 2

    # Retrieve
    results = embedding_service.search("terminate thirty days notice", top_k=2, document_ids=[test_doc_id])
    assert len(results) > 0
    assert results[0]["page_number"] == 1
    assert "terminate" in results[0]["text_excerpt"].lower()

    # Delete and verify vector cleanup
    deleted = embedding_service.delete_document(test_doc_id)
    assert deleted is True
    after_delete = embedding_service.search("terminate thirty days notice", top_k=2, document_ids=[test_doc_id])
    assert len(after_delete) == 0


# 5. Atomic Claim Extraction
def test_atomic_claim_extraction():
    answer = "Under the agreement, Acme Corp retains CloudTech Inc. Either party may terminate with 30 days notice. The liability cap is $500,000."
    claims = claim_extraction_service.extract_atomic_claims(answer)
    assert len(claims) >= 2
    assert any("terminate" in c.lower() for c in claims)


# 6. Supported, Contradicted, and Insufficient-Evidence Claims
def test_claim_verification_all_classes():
    # Supported
    claim_sup = "Either party may terminate the agreement upon 30 days written notice."
    evidence = [
        CitationItem(
            chunk_id="c1",
            document_id="d1",
            document_name="Agreement.pdf",
            page_number=3,
            text_excerpt="Either party may terminate the agreement upon 30 days prior written notice to the other party.",
            retrieval_score=0.92
        )
    ]
    res_sup = verification_service.heuristic_verifier.verify_claim(claim_sup, evidence)
    assert res_sup.verdict == "SUPPORTED"
    assert res_sup.confidence_score >= 0.60
    assert res_sup.source_page == 3

    # Contradicted (number mismatch: 60 vs 30)
    claim_con = "Either party may terminate the agreement upon 60 days written notice."
    res_con = verification_service.heuristic_verifier.verify_claim(claim_con, evidence)
    assert res_con.verdict == "CONTRADICTED"
    assert "Contradiction identified" in res_con.rationale

    # Insufficient Evidence
    claim_ins = "The contractor must hold valid maritime safety credentials in Zurich."
    res_ins = verification_service.heuristic_verifier.verify_claim(claim_ins, [])
    assert res_ins.verdict == "INSUFFICIENT_EVIDENCE"


# 7. Mitigation & Re-verification
def test_mitigation_and_reverification():
    original_text = "The contract requires 60 days notice. The party must be licensed in Mars."
    claims = [
        ClaimVerificationItem(
            id="1",
            claim_text="The contract requires 60 days notice.",
            verdict="CONTRADICTED",
            confidence_score=0.85,
            evidence_text="The contract requires 30 days notice.",
            source_doc_name="Doc.pdf",
            source_page=1,
            retrieval_score=0.8,
            rationale="Divergent notice days."
        ),
        ClaimVerificationItem(
            id="2",
            claim_text="The party must be licensed in Mars.",
            verdict="INSUFFICIENT_EVIDENCE",
            confidence_score=0.90,
            evidence_text="",
            source_doc_name="Doc.pdf",
            source_page=1,
            retrieval_score=0.1,
            rationale="No mention of Mars."
        )
    ]
    mitigated_res = mitigation_service.mitigate_answer(
        original_answer=original_text,
        claims=claims
    )
    assert mitigated_res.mitigated_answer != original_text
    assert len(mitigated_res.removed_claims) == 1
    assert len(mitigated_res.revised_claims) == 1
    assert "Correction" in mitigated_res.mitigated_answer
    assert mitigated_res.audit_trail["human_review_required"] is True


# 8. Missing API Keys & Provider Fallback
def test_missing_api_keys_fallback():
    res = generation_service.generate_answer(
        question="What is the notice period?",
        context="Either party may terminate this Agreement by providing thirty (30) days written notice.",
        provider="gemini"  # Even if gemini key is empty, gracefully falls back to grounded demo engine
    )
    assert "answer" in res
    assert len(res["answer"]) > 10


# 9. Invalid or Empty PDF Upload Validation
def test_invalid_and_empty_pdf_upload():
    # Non-PDF extension
    res_txt = client.post(
        "/api/documents/upload",
        files={"file": ("test.txt", b"hello world", "text/plain")}
    )
    assert res_txt.status_code == 400

    # Empty PDF file
    res_empty = client.post(
        "/api/documents/upload",
        files={"file": ("empty.pdf", b"", "application/pdf")}
    )
    assert res_empty.status_code == 400

    # Corrupted PDF header
    res_corrupt = client.post(
        "/api/documents/upload",
        files={"file": ("corrupt.pdf", b"NOT_A_PDF_HEADER_12345", "application/pdf")}
    )
    assert res_corrupt.status_code == 400


# 10. End-to-End Upload, Summarize, Q&A, Review, and Delete API Flow
def test_full_document_lifecycle_api(tmp_path):
    pdf_path = str(tmp_path / "lifecycle_contract.pdf")
    generate_synthetic_pdf(
        pdf_path,
        "Lifecycle Service Agreement",
        [
            ["This Agreement is between Alpha Corp and Omega Inc. Monthly fee is $15,000 due within 30 days."],
            ["Section 8: Termination requires 45 days written notice. Governed by the laws of Delaware."]
        ]
    )
    with open(pdf_path, "rb") as f:
        upload_res = client.post(
            "/api/documents/upload",
            files={"file": ("lifecycle_contract.pdf", f.read(), "application/pdf")}
        )
    assert upload_res.status_code == 200
    doc_id = upload_res.json()["document_id"]

    # Summarize
    sum_res = client.post(f"/api/documents/{doc_id}/summarize", json={"document_id": doc_id})
    assert sum_res.status_code == 200
    assert "executive_summary" in sum_res.json()

    # RAG Q&A
    ask_res = client.post("/api/chat/ask", json={
        "question": "What is the monthly fee and termination notice?",
        "document_ids": [doc_id],
        "top_k": 3,
        "verify_hallucinations": True
    })
    assert ask_res.status_code == 200
    assert "raw_answer" in ask_res.json()
    assert len(ask_res.json()["citations"]) > 0

    # Legal Document Review
    rev_res = client.post("/api/review/analyze", json={"document_id": doc_id})
    assert rev_res.status_code == 200
    assert "extracted_clauses" in rev_res.json()

    # Delete Document & Vector Cleanup
    del_res = client.delete(f"/api/documents/{doc_id}")
    assert del_res.status_code == 200


# 11. Evaluation Metrics & Report Export
def test_evaluation_and_reports_api():
    eval_res = client.post("/api/evaluation/run", json={"sample_size": 8})
    assert eval_res.status_code == 200
    data = eval_res.json()
    assert 0.0 <= data["overall_accuracy"] <= 1.0
    assert "confusion_matrix" in data
    assert len(data["comparison"]) == 3

    # PDF Report export
    pdf_res = client.post("/api/reports/generate-pdf", json={
        "document_title": "Test Legal Report",
        "query_text": "Termination inquiry",
        "raw_answer": "Original answer",
        "mitigated_answer": "Mitigated answer",
        "hallucination_rate": 0.0,
        "claims": []
    })
    assert pdf_res.status_code == 200
    assert pdf_res.headers["content-type"] == "application/pdf"

    # CSV Report export
    csv_res = client.post("/api/reports/generate-csv", json={
        "claims": [{"claim_text": "Sample claim", "verdict": "SUPPORTED", "confidence_score": 0.9}]
    })
    assert csv_res.status_code == 200
    assert "text/csv" in csv_res.headers["content-type"]
