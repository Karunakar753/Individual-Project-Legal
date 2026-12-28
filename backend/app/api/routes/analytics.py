from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
import json

from backend.app.core.database import get_db
from backend.app.models.database_models import Document, QueryHistory, ClaimRecord, EvaluationResult

router = APIRouter()

@router.get("/analytics/overview", tags=["Analytics"])
def get_analytics_overview(db: Session = Depends(get_db)):
    doc_count = db.query(Document).count()
    query_count = db.query(QueryHistory).count()
    claim_count = db.query(ClaimRecord).count()

    supported_count = db.query(ClaimRecord).filter(ClaimRecord.verdict == "SUPPORTED").count()
    contradicted_count = db.query(ClaimRecord).filter(ClaimRecord.verdict == "CONTRADICTED").count()
    insufficient_count = db.query(ClaimRecord).filter(ClaimRecord.verdict == "INSUFFICIENT_EVIDENCE").count()
    inconclusive_count = db.query(ClaimRecord).filter(ClaimRecord.verdict == "INCONCLUSIVE").count()

    avg_latency = db.query(func.avg(QueryHistory.latency_ms)).scalar() or 0.0

    recent_queries = db.query(QueryHistory).order_by(QueryHistory.created_at.desc()).limit(5).all()
    recent_docs = db.query(Document).order_by(Document.created_at.desc()).limit(5).all()

    # Get latest evaluation result if any
    latest_eval = db.query(EvaluationResult).order_by(EvaluationResult.created_at.desc()).first()
    eval_summary = None
    if latest_eval:
        comparison_list = []
        try:
            comparison_list = json.loads(latest_eval.comparison_data_json)
        except Exception:
            pass

        eval_summary = {
            "dataset_name": latest_eval.dataset_name,
            "accuracy": latest_eval.accuracy,
            "f1_score": latest_eval.f1_score,
            "precision": latest_eval.precision,
            "recall": latest_eval.recall,
            "comparison": comparison_list
        }

    return {
        "stats": {
            "documents_count": doc_count,
            "queries_answered": query_count,
            "claims_checked": claim_count,
            "supported_claims": supported_count,
            "contradicted_claims": contradicted_count,
            "insufficient_claims": insufficient_count,
            "inconclusive_claims": inconclusive_count,
            "avg_latency_ms": round(float(avg_latency), 2),
            "hallucination_detection_rate": round(
                (contradicted_count + insufficient_count) / max(1, claim_count), 3
            ) if claim_count > 0 else 0.0
        },
        "recent_documents": [
            {
                "id": d.id,
                "title": d.title,
                "original_name": d.original_name,
                "doc_type": d.doc_type,
                "page_count": d.page_count,
                "created_at": d.created_at
            }
            for d in recent_docs
        ],
        "recent_queries": [
            {
                "id": q.id,
                "question": q.question,
                "provider": q.provider,
                "latency_ms": q.latency_ms,
                "created_at": q.created_at
            }
            for q in recent_queries
        ],
        "benchmark_evaluation": eval_summary
    }
