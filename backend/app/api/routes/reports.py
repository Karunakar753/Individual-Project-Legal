from typing import Dict, Any, List
from fastapi import APIRouter, Response, HTTPException
from pydantic import BaseModel

from backend.app.services.report_service import report_service

router = APIRouter()

class PDFReportRequest(BaseModel):
    document_title: str = "Legal Document Analysis"
    query_text: str = "Legal Query"
    raw_answer: str = ""
    mitigated_answer: str = ""
    provider_used: str = "Legal RAG Engine"
    hallucination_rate: float = 0.0
    claims: List[Dict[str, Any]] = []

class CSVReportRequest(BaseModel):
    claims: List[Dict[str, Any]] = []

@router.post("/reports/generate-pdf", tags=["Reports"])
def export_pdf_report(req: PDFReportRequest):
    try:
        pdf_bytes = report_service.generate_pdf_report(req.dict())
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={"Content-Disposition": 'attachment; filename="legal_rag_audit_report.pdf"'}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate PDF report: {str(e)}")

@router.post("/reports/generate-csv", tags=["Reports"])
def export_csv_report(req: CSVReportRequest):
    try:
        csv_text = report_service.generate_csv_report(req.claims)
        return Response(
            content=csv_text,
            media_type="text/csv",
            headers={"Content-Disposition": 'attachment; filename="claims_verification_data.csv"'}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate CSV export: {str(e)}")
