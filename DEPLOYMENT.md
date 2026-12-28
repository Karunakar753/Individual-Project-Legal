# Deployment Guide: Legal RAG Hallucination Detection & Mitigation

This guide details step-by-step deployment for the **Frontend (Vercel)** and **Backend (Render)**, including persistent storage for ChromaDB and uploaded legal documents.

---

## 1. Git & GitHub Preparation

1. Verify that `.gitignore` is present in the root directory so local `.db` files, `chroma_db/`, `uploads/`, `node_modules/`, and `.env` secrets are never committed.
2. Stage and push the repository to GitHub:
   ```bash
   git add .
   git commit -m "Initial commit: Legal RAG Hallucination Detection & Mitigation"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo-name>.git
   git push -u origin main
   ```

---

## 2. Backend Deployment on Render (with Persistent Storage)

> **Important Note on Ephemeral Filesystems:** Standard free-tier cloud containers wipe local filesystems on restart. To persist uploaded legal PDFs, SQLite metadata, and ChromaDB vector indexes across deployments, either:
> 1. Attach a **Render Persistent Disk** (configured automatically via `render.yaml`), OR
> 2. Set `DATABASE_URL` to a managed **PostgreSQL** instance (e.g., Render Postgres / Supabase / Neon).

### Step-by-Step Render Setup
1. Log in to [Render](https://render.com) and click **New +** -> **Blueprint** (or **Web Service**).
2. Connect your GitHub repository.
3. If configuring manually as a **Web Service**:
   - **Runtime**: `Python 3`
   - **Build Command**: `pip install -r backend/requirements.txt`
   - **Start Command**: `uvicorn backend.app.main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path**: `/api/health`
4. Attach a **Disk** under the **Disks** tab:
   - **Name**: `legal-rag-persistent-data`
   - **Mount Path**: `/var/data`
   - **Size**: `10 GB`
5. Configure **Environment Variables** in the Render Dashboard:
   - `DATABASE_URL` = `sqlite:////var/data/legal_rag.db` (or your managed PostgreSQL URI)
   - `CHROMA_PERSIST_DIRECTORY` = `/var/data/chroma_db`
   - `UPLOAD_DIRECTORY` = `/var/data/uploads`
   - `DEFAULT_PROVIDER` = `gemini` (or `openai` / `demo`)
   - `GEMINI_API_KEY` = `<your-gemini-api-key>`
   - `OPENAI_API_KEY` = `<your-openai-api-key>`
   - `CORS_ORIGINS` = `["https://your-frontend-domain.vercel.app"]`
6. Deploy the service and copy the live backend URL (e.g., `https://legal-rag-backend.onrender.com`).

---

## 3. Frontend Deployment on Vercel

1. Log in to [Vercel](https://vercel.com) and click **Add New...** -> **Project**.
2. Import your GitHub repository.
3. Configure the build settings:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Add the **Environment Variable**:
   - **Key**: `VITE_API_BASE_URL`
   - **Value**: `https://legal-rag-backend.onrender.com/api`
5. Click **Deploy**. Notice that `frontend/vercel.json` is pre-configured to handle client-side SPA routing (`/* -> /index.html`).

---

## 4. Troubleshooting Common Issues

| Issue | Cause | Resolution |
| :--- | :--- | :--- |
| **CORS Error in Browser Console** | Frontend domain not allowed by backend CORS policy | Add your Vercel URL to `CORS_ORIGINS` in `backend/.env` or Render Environment Variables. |
| **404 on Page Refresh in Vercel** | SPA routes handled by server instead of `index.html` | Ensure `frontend/vercel.json` is inside the `frontend/` directory. |
| **413 Request Entity Too Large** | PDF exceeds `MAX_UPLOAD_SIZE_MB` | Increase `MAX_UPLOAD_SIZE_MB` in backend environment variables. |
| **Missing API Key Warning** | `GEMINI_API_KEY` / `OPENAI_API_KEY` not set | Either add your API key in the **Settings** UI page / `.env` or run in **Deterministic Demo Mode**. |
| **Scanned PDF Returns Empty Chunks** | Uploaded PDF contains scanned images without an embedded text layer | The system flags `is_scanned: true` and `ocr_needed: true`. Pre-process scanned PDFs with OCR (`ocrmypdf` or Tesseract) prior to upload. |
