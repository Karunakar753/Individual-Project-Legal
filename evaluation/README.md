# Legal RAG Hallucination Evaluation Lab

This module provides reproducible empirical evaluation for **Claim-Level Hallucination Detection and Mitigation in Legal Document Summarization and Review**.

## 1. Benchmark Dataset (`evaluation/data/benchmark_dataset.json`)

The evaluation dataset (`Legal-Bench-Claims-v1`) contains annotated factual claims paired with source legal passages, exact page references, and ground-truth Natural Language Inference (NLI) entailment labels:

- **`SUPPORTED`**: The claim is strictly entailed and directly confirmed by the source legal passage.
- **`CONTRADICTED`**: The claim conflicts with the source passage (e.g., altered notice periods, conflicting monetary caps, reversed judicial rulings, or inverted polarity).
- **`INSUFFICIENT_EVIDENCE`**: The source passage does not contain sufficient factual predicates to either substantiate or refute the claim.

### Replacing or Extending the Dataset

To evaluate custom legal annotations:
1. Open `evaluation/data/benchmark_dataset.json`.
2. Add or replace entries in the `"claims"` array following the schema:
   ```json
   {
     "id": "unique_id",
     "document_name": "Source_Document.pdf",
     "claim_text": "Atomic factual assertion to test.",
     "evidence_passage": "Retrieved passage from the legal document.",
     "page_number": 1,
     "ground_truth_label": "SUPPORTED | CONTRADICTED | INSUFFICIENT_EVIDENCE"
   }
   ```

## 2. Running the Reproducible Evaluation Script

From the project root directory, run:

```bash
python evaluation/evaluate.py
```

### Metrics Calculated (via `scikit-learn`)
- **Overall Claim Classification Accuracy** (`accuracy_score`)
- **Macro & Per-Class Precision, Recall, and F1-Score** (`precision_recall_fscore_support`)
- **3x3 Empirical Confusion Matrix** (`confusion_matrix`)
- **Comparative Framework Analysis**:
  1. *Baseline LLM (No RAG)*
  2. *Standard RAG (Retrieval without Verification)*
  3. *Proposed Verified RAG + Evidence-Grounded Mitigation*
