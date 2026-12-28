# System Architecture & Data Flow

## 1. Architectural Overview

The **Legal RAG Hallucination Detection & Mitigation Engine** is designed as a decoupled, modular, production-ready system separating UI presentation, REST API orchestration, PDF processing, semantic vector indexing, multi-provider LLM generation, NLI claim verification, and empirical evaluation.

```mermaid
flowchart TD
    subgraph Frontend["Frontend (React 18 + Vite + Tailwind CSS)"]
        UI_Dash["Dashboard & Analytics"]
        UI_Docs["Document Management"]
        UI_Sum["Legal Summarizer"]
        UI_QA["RAG Question Answering"]
        UI_Ver["Hallucination Split-Screen Audit"]
        UI_Rev["Legal Clause Review"]
        UI_Eval["Evaluation Lab (Recharts)"]
        UI_Rep["PDF / CSV Report Exporter"]
    end

    subgraph API["FastAPI Backend Layer (/api)"]
        R_Docs["/documents"]
        R_Chat["/chat/ask"]
        R_Hall["/hallucination/verify & /mitigate"]
        R_Rev["/review/analyze"]
        R_Eval["/evaluation/run"]
        R_Rep["/reports/generate-*"]
    end

    subgraph Services["Core NLP & RAG Services"]
        S_PDF["PDFService (PyMuPDF)"]
        S_Chunk["ChunkingService (Page-Preserving)"]
        S_Embed["EmbeddingService (ChromaDB HNSW)"]
        S_Ret["RetrievalService (Top-K Semantic)"]
        S_Gen["GenerationService (Gemini / OpenAI / Grounded Demo)"]
        S_Claim["ClaimExtractionService (Atomic Decomposition)"]
        S_Ver["VerificationService (NLI & LLM Entailment)"]
        S_Mit["MitigationService (Pruning & Revision + Audit Trail)"]
    end

    subgraph Storage["Persistence Layer"]
        DB_SQL[("SQLite / PostgreSQL Metadata DB")]
        DB_Vec[("ChromaDB Persistent Vector Store")]
        FS_PDF[("Sanitized PDF Upload Storage")]
    end

    Frontend -->|Axios REST JSON| API
    R_Docs --> S_PDF --> S_Chunk --> S_Embed
    S_PDF --> FS_PDF
    S_Chunk --> DB_SQL
    S_Embed --> DB_Vec
    R_Chat --> S_Ret --> S_Gen --> S_Claim --> S_Ver
    R_Hall --> S_Claim --> S_Ver --> S_Mit
    S_Ver --> DB_SQL
    S_Mit --> DB_SQL
```

---

## 2. End-to-End Data Flow

### A. Document Ingestion & Indexing Pipeline
1. **Upload Validation**: Validates `.pdf` extension, checks `%PDF` magic bytes, enforces configurable size limits (`25MB`), sanitizes filenames against path traversal, and prevents duplicate ingestion.
2. **Page-Preserving Extraction (`PDFService`)**: Uses `PyMuPDF` (`pymupdf`) to extract text page-by-page (`1`-indexed), detects scanned/image-only PDFs (`< 60` chars/page average) to trigger OCR notices, and identifies legal document category (`judgment`, `contract`, `notice`, `general_legal`) and named parties.
3. **Semantic Overlapping Chunking (`ChunkingService`)**: Splits text along paragraph boundaries first, falling back to sliding windows (`800` chars, `150` overlap) while preserving `document_id`, `page_number`, `char_start`, and `char_end`.
4. **Vector Indexing (`EmbeddingService`)**: Computes normalized dense 384-D embeddings and upserts chunks into a persistent `ChromaDB` collection (`hnsw:space = cosine`).

### B. Grounded RAG & Prompt Injection Defense
1. **Scoped Semantic Retrieval (`RetrievalService`)**: Queries `ChromaDB` with optional `document_id` metadata filters and formats retrieved chunks with explicit source citations (`[Document | Page | Relevance]`).
2. **Untrusted Data Isolation (`GenerationService`)**: Wraps retrieved passages inside `<untrusted_document_context>` tags and enforces system instructions prohibiting execution of instructions embedded inside uploaded PDFs.

### C. Atomic Claim Verification & Hallucination Mitigation
1. **Atomic Decomposition (`ClaimExtractionService`)**: Segments generated responses into isolated, falsifiable factual statements while stripping conversational boilerplate.
2. **Multi-Stage Entailment Verification (`VerificationService`)**:
   - Retrieves claim-specific evidence passages.
   - Evaluates numerical/date/currency consistency, negation polarity, and lexical/semantic entailment via `BaseClaimVerifier` (`HeuristicNLIVerifier` or `LLMClaimVerifier`).
   - Classifies each claim into `SUPPORTED`, `CONTRADICTED`, `INSUFFICIENT_EVIDENCE`, or `INCONCLUSIVE` with calibrated confidence scores.
3. **Evidence-Grounded Mitigation (`MitigationService`)**:
   - Prunes `INSUFFICIENT_EVIDENCE` claims.
   - Replaces `CONTRADICTED` claims with direct source-cited corrections.
   - Re-verifies the revised output and logs a complete audit trail (`MitigationRecord`).
