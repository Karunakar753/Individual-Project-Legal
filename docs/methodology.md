# NLP Methodology: Hallucination Detection & Mitigation in Legal RAG

## 1. Problem Formulation in Legal NLP

Large Language Models (LLMs) deployed for legal document summarization and question answering exhibit two primary failure modes:
1. **Intrinsic Hallucinations**: Generating assertions that directly contradict the source legal instrument (e.g., stating a 60-day termination notice period when Section 9.2 specifies 30 days, or reversing an appellate ruling).
2. **Extrinsic Hallucinations**: Fabricating plausible-sounding legal citations, statutory amendments, or contractual covenants that do not exist in the provided document corpus.

In legal review, either error compromises professional reliability. Standard Retrieval-Augmented Generation (RAG) reduces extrinsic hallucinations by conditioning generation on retrieved passages, but does not prevent the generator from misinterpreting clauses or conflating numerical obligations.

---

## 2. Proposed Multi-Stage Verification Pipeline

Our framework augments RAG with a post-generation **Atomic Claim Verification & Mitigation Loop**:

### Stage 1: Atomic Factual Claim Decomposition
Given a generated response $Y$, the `ClaimExtractionService` segments $Y$ into an ordered set of atomic, self-contained factual claims $C = \{c_1, c_2, \dots, c_m\}$:
-Conversational preambles and non-falsifiable meta-statements are stripped.
- Sentences containing compound coordinate clauses (`;`, `, and further`) are split while preserving legal citation abbreviations (`v.`, `Inc.`, `Ltd.`, `Sec.`, `Art.`).

### Stage 2: Claim-Specific Evidence Retrieval
Rather than relying solely on the question-level context, each atomic claim $c_i$ is independently queried against the persistent `ChromaDB` index to retrieve the top-$k$ most semantically aligned passages $E_i = \{e_{i,1}, \dots, e_{i,k}\}$ along with exact source page numbers.

### Stage 3: Natural Language Inference (NLI) Entailment Classification
Each pair $(c_i, E_i)$ is evaluated by a modular verifier implementing `BaseClaimVerifier`:
- **Numerical, Date, and Monetary Consistency Check**: Extracts quantitative tokens ($\$, \%, \text{dates}, \text{durations}$) from $c_i$ and $E_i$. Divergence on shared predicates triggers a `CONTRADICTED` classification.
- **Polarity & Negation Alignment**: Detects negation inversions (`not liable` vs `liable`, `prohibited` vs `permitted`, `set aside` vs `affirmed`).
- **Substantive Predicate Overlap & LLM NLI**: Computes content-predicate entailment or prompts a zero-temperature LLM NLI evaluator to assign one of four formal labels:
  1. `SUPPORTED`: Strictly entailed by $E_i$.
  2. `CONTRADICTED`: Directly refuted by $E_i$.
  3. `INSUFFICIENT_EVIDENCE`: Unsubstantiated by $E_i$.
  4. `INCONCLUSIVE`: Ambiguous or partial overlap.

> **Important Distinction**: Semantic retrieval similarity (`retrieval_score`) measures topical proximity in vector space and is **never** equated with truth probability. Verification confidence is calibrated separately based on entailment evidence.

### Stage 4: Evidence-Grounded Mitigation & Audit Trail
When `Hallucination Rate` $> 0$:
1. Claims classified as `INSUFFICIENT_EVIDENCE` are pruned from the final output.
2. Claims classified as `CONTRADICTED` are replaced with verbatim or strictly grounded corrections citing the exact document name and page number.
3. The mitigated response $Y'$ is passed back through the verification engine to confirm residual hallucination reduction and logged in an immutable audit trail (`MitigationRecord`).
