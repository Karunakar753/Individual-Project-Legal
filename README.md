# Hallucination Detection and Mitigation in Generated Text via Retrieval-Augmented Generation (RAG), Applied to Legal Document Summarization and Review

**Domain:** Natural Language Processing (NLP), Artificial Intelligence, Information Retrieval, and Generative AI.

---

## 1. Project Overview

This repository implements a complete, production-style Legal AI platform that enables users to upload legal PDFs (court judgments, commercial contracts, statutory notices, and agreements), generate structured summaries, ask natural-language legal questions, perform automated clause reviews, and **detect and mitigate factual hallucinations** in AI-generated text.

### Core Research Contributions
1. **Page-Preserving Legal RAG**: Extracts PDF text via `PyMuPDF` while retaining exact page boundaries, metadata, and scanned-document (OCR required) detection, indexing overlapping chunks into a persistent `ChromaDB` HNSW cosine collection.
2. **Atomic Claim Decomposition**: Splits generated responses into isolated, falsifiable factual statements while preserving legal citation syntax.
3. **Multi-Stage Claim Verification Engine**: Independently retrieves evidence for each atomic claim and classifies entailment into four formal categories:
   - `SUPPORTED` (Strictly entailed by source text)
   - `CONTRADICTED` (Numerical, date, monetary, or polarity conflict with source text)
   - `INSUFFICIENT_EVIDENCE` (Not substantiated by the uploaded legal corpus)
   - `INCONCLUSIVE` (Ambiguous or partial overlap)
4. **Evidence-Grounded Mitigation & Audit Trail**: Prunes unsupported claims, rewrites contradicted statements using verbatim source citations and page references, re-verifies the mitigated answer, and logs an immutable audit record.
5. **Reproducible Evaluation Lab**: Evaluates claim verification performance against ground-truth annotations using `scikit-learn` (Accuracy, Macro Precision/Recall/F1, 3x3 Confusion Matrix) across three paradigms (*Baseline LLM*, *Standard RAG*, and *Proposed Verified RAG + Mitigation*).

> **Responsible AI & Legal Disclaimer:** This application is an AI research and document analysis system. It does **not** guarantee legal accuracy, provide formal legal counsel, or replace a qualified lawyer.

---

## 2. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, Tailwind CSS, React Router v6, Axios, Lucide React, Recharts |
| **Backend** | Python 3.11/3.12, FastAPI, Uvicorn, Pydantic v2, SQLAlchemy (SQLite / PostgreSQL) |
| **PDF & NLP** | PyMuPDF (`pymupdf`), ChromaDB Persistent Vector Store, Scikit-Learn, ReportLab |
| **LLM Providers** | Google Gemini API (`google-generativeai`), OpenAI API (`openai`), Deterministic Offline Grounded Engine |
| **Deployment** | Vercel (Frontend SPA), Render (Backend Web Service + Persistent Disk) |

---

## 3. Repository Structure

```text
├── frontend/
│   ├── public/                  # Favicon and static assets
│   ├── src/
│   │   ├── layouts/             # Responsive sidebar & header (AppLayout.jsx)
│   │   ├── pages/               # Landing, Dashboard, Documents, Summarize, AskLegalAI,
│   │   │                        # HallucinationDetection, DocumentReview, EvaluationLab, Reports, Settings
│   │   ├── services/            # Axios API client (api.js)
│   │   ├── App.jsx              # Route definitions
│   │   └── main.jsx             # React DOM root
│   ├── package.json
│   ├── vite.config.js
│   ├── vercel.json
│   └── .env.example
├── backend/
│   ├── app/
│   │   ├── api/routes/          # REST endpoints (health, documents, chat, hallucination, review, evaluation, reports, settings, analytics)
│   │   ├── core/                # Config (config.py) & SQLAlchemy setup (database.py)
│   │   ├── models/              # Database ORM models (database_models.py)
│   │   ├── schemas/             # Pydantic v2 schemas (models.py)
│   │   ├── services/            # PDF, Chunking, Embedding, Retrieval, Generation,
│   │   │                        # ClaimExtraction, Verification, Mitigation, Review, Evaluation, Report, Seed
│   │   ├── dependencies.py      # FastAPI dependency providers
│   │   └── main.py              # FastAPI application entrypoint
│   ├── tests/
│   │   └── test_pipeline.py     # Unit & integration test suite (11 comprehensive tests)
│   ├── requirements.txt
│   └── .env.example
├── evaluation/
│   ├── data/
│   │   └── benchmark_dataset.json
│   ├── evaluate.py              # Standalone CLI evaluation script
│   └── README.md
├── docs/
│   ├── architecture.md
│   └── methodology.md
├── render.yaml
├── DEPLOYMENT.md
└── README.md
```

---

## 4. Local Setup & Execution Instructions

### Prerequisites
- **Python** 3.11 or 3.12+
- **Node.js** 18+ and **npm**

---

### Option A: Windows PowerShell

#### 1. Backend Setup & Start
```powershell
# 1. Create and activate virtual environment (optional if packages are installed globally)
python -m venv venv
.\venv\Scripts\Activate.ps1

# 2. Install backend dependencies
python -m pip install -r backend\requirements.txt

# 3. Copy environment template
Copy-Item backend\.env.example backend\.env

# 4. Run Backend Tests
python -m pytest backend/tests/test_pipeline.py -v

# 5. Run Standalone Benchmark Evaluation Script
python evaluation/evaluate.py

# 6. Start FastAPI Backend Server (runs on http://localhost:8000)
python -m uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 --reload
```

#### 2. Frontend Setup & Start (Open a new PowerShell terminal)
```powershell
cd frontend

# 1. Copy environment template
Copy-Item .env.example .env

# 2. Install Node packages
npm install

# 3. Start Vite Development Server (runs on http://localhost:5173)
npm run dev

# 4. Build for Production
npm run build
```

---

### Option B: macOS / Linux (Bash / Zsh)

#### 1. Backend Setup & Start
```bash
# 1. Create and activate virtual environment
python3 -m venv venv
source venv/bin/activate

# 2. Install backend dependencies
pip install -r backend/requirements.txt

# 3. Copy environment template
cp backend/.env.example backend/.env

# 4. Run Backend Tests
pytest backend/tests/test_pipeline.py -v

# 5. Run Standalone Benchmark Evaluation Script
python3 evaluation/evaluate.py

# 6. Start FastAPI Backend Server
uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 --reload
```

#### 2. Frontend Setup & Start
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

---

## 5. Environment Variables

### Backend (`backend/.env`)
| Variable | Default | Description |
| :--- | :--- | :--- |
| `DEFAULT_PROVIDER` | `demo` | `demo`, `gemini`, or `openai` |
| `GEMINI_API_KEY` | `""` | Google Gemini API Key (optional; falls back to Demo Mode if empty) |
| `GEMINI_MODEL` | `gemini-1.5-pro` | Configured Gemini model name |
| `OPENAI_API_KEY` | `""` | OpenAI API Key (optional; falls back to Demo Mode if empty) |
| `OPENAI_MODEL` | `gpt-4o-mini` | Configured OpenAI model name |
| `DATABASE_URL` | `sqlite:///./legal_rag.db` | SQLite path locally or PostgreSQL URI in production |
| `CHROMA_PERSIST_DIRECTORY` | `./chroma_db` | Directory for persistent ChromaDB HNSW storage |
| `UPLOAD_DIRECTORY` | `./uploads` | Directory for uploaded PDF files |
| `MAX_UPLOAD_SIZE_MB` | `25` | Maximum allowed PDF file size in MB |

### Frontend (`frontend/.env`)
| Variable | Default | Description |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | `http://localhost:8000/api` | Backend REST API base URL |

---

## 6. Key API Endpoints

Interactive Swagger documentation is available at `http://localhost:8000/api/docs` when the backend is running:
- `GET /api/health` — System and vector store health status
- `POST /api/documents/upload` — Upload, validate, extract, chunk, and index a PDF
- `GET /api/documents` — List all indexed legal documents
- `GET /api/documents/{id}` — Retrieve document metadata and page-referenced chunks
- `DELETE /api/documents/{id}` — Delete document file, SQLite metadata, and ChromaDB vectors
- `POST /api/documents/{id}/summarize` — Generate structured legal summary with quotes & page refs
- `POST /api/chat/ask` — Grounded RAG Q&A with automatic claim verification
- `POST /api/hallucination/verify` — Decompose text into atomic claims and verify against evidence
- `POST /api/hallucination/mitigate` — Prune/revise unsupported claims and produce side-by-side audit diff
- `POST /api/review/analyze` — Extract clauses, deadlines, monetary amounts, and inconsistencies
- `POST /api/evaluation/run` — Execute benchmark evaluation using `scikit-learn`
- `POST /api/reports/generate-pdf` & `/generate-csv` — Export downloadable PDF and CSV audit reports
