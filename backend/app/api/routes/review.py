from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from backend.app.core.database import get_db
from backend.app.models.database_models import Document, DocumentChunk
from backend.app.schemas.models import ReviewAnalyzeRequest, ReviewAnalyzeResponse
from backend.app.services.review_service import legal_review_service

router = APIRouter()

@router.post("/review/analyze", response_model=ReviewAnalyzeResponse, tags=["Document Review"])
def review_legal_document(
    req: ReviewAnalyzeRequest,
    db: Session = Depends(get_db)
):
    doc = db.query(Document).filter(Document.id == req.document_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")

    chunks = db.query(DocumentChunk).filter(DocumentChunk.document_id == req.document_id).order_by(DocumentChunk.chunk_index).all()
    if not chunks:
        raise HTTPException(status_code=400, detail="Document contains no indexed text to review.")

    # Convert chunks to page format
    pages_dict = {}
    for c in chunks:
        p_num = c.page_number
        if p_num not in pages_dict:
            pages_dict[p_num] = []
        pages_dict[p_num].append(c.text)

    pages_content = [
        {"page_number": p_num, "text": " ".join(texts)}
        for p_num, texts in sorted(pages_dict.items())
    ]

    analysis = legal_review_service.analyze_document(
        document_id=doc.id,
        title=doc.title,
        pages_content=pages_content
    )

    return analysis
