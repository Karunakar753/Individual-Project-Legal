from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
import json

from backend.app.core.database import get_db
from backend.app.models.database_models import EvaluationResult
from backend.app.schemas.models import EvaluationRunRequest, EvaluationRunResponse
from backend.app.services.evaluation_service import evaluation_service

router = APIRouter()

@router.post("/evaluation/run", response_model=EvaluationRunResponse, tags=["Evaluation Lab"])
def run_evaluation_experiment(
    req: EvaluationRunRequest,
    db: Session = Depends(get_db)
):
    result = evaluation_service.run_evaluation(
        dataset_name=req.dataset_name or "Legal-Bench-Claims-v1",
        sample_size=req.sample_size or 30
    )

    # Save experiment record to database
    db_record = EvaluationResult(
        id=result.experiment_id,
        experiment_name=f"Evaluation-{result.dataset_name}",
        dataset_name=result.dataset_name,
        total_claims=result.total_evaluated_claims,
        precision=result.precision_macro,
        recall=result.recall_macro,
        f1_score=result.f1_macro,
        accuracy=result.overall_accuracy,
        confusion_matrix_json=json.dumps(result.confusion_matrix),
        comparison_data_json=json.dumps([m.dict() for m in result.comparison])
    )
    db.add(db_record)
    db.commit()

    return result

@router.get("/evaluation/benchmark", tags=["Evaluation Lab"])
def get_benchmark_info():
    evaluation_service._ensure_benchmark_dataset()
    with open(evaluation_service.BENCHMARK_FILE_PATH, "r", encoding="utf-8") as f:
        dataset = json.load(f)

    return {
        "dataset_name": dataset.get("dataset_name"),
        "version": dataset.get("version"),
        "total_claims": len(dataset.get("claims", [])),
        "classes": dataset.get("classes", []),
        "description": dataset.get("description")
    }
