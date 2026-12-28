import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  HelpCircle,
  Sparkles,
  ArrowRight,
  FileText,
  Clock,
  Layers,
  FileCheck,
  RefreshCw,
  GitCompare,
  History,
  ShieldAlert
} from 'lucide-react';
import api from '../services/api';

const SAMPLE_LEGAL_ANSWER = `Under the Master Services Agreement, Acme Enterprise Solutions Corp. retains CloudTech Infrastructure Inc. for cloud database hosting. Either party may terminate the agreement without cause upon thirty (30) days prior written notice. The provider's cumulative aggregate liability is completely uncapped and unlimited for any breach of contract. Client must pay monthly subscription fees in the sum of $25,000 within thirty days of invoice. Furthermore, the Supreme Court of Apexia ordered the appellant to pay a punitive fine of $5,000,000 to the state treasury.`;

export default function HallucinationDetection() {
  const location = useLocation();
  const preloaded = location.state;

  const [documents, setDocuments] = useState([]);
  const [selectedDocIds, setSelectedDocIds] = useState(preloaded?.document_ids || []);
  const [inputText, setInputText] = useState(preloaded?.text || SAMPLE_LEGAL_ANSWER);
  const [queryId, setQueryId] = useState(preloaded?.query_id || null);

  const [verifying, setVerifying] = useState(false);
  const [mitigating, setMitigating] = useState(false);
  const [verificationReport, setVerificationReport] = useState(preloaded?.preloaded_report || null);
  const [mitigationResult, setMitigationResult] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.listDocuments().then(res => {
      setDocuments(res.data);
      if (selectedDocIds.length === 0 && res.data.length > 0) {
        setSelectedDocIds([res.data[0].id]);
      }
    });
  }, []);

  const handleRunVerification = () => {
    if (!inputText.trim()) return;

    setVerifying(true);
    setError(null);
    setMitigationResult(null);

    api.verifyText({
      text: inputText.trim(),
      document_ids: selectedDocIds,
    })
      .then(res => {
        setVerificationReport(res.data);
      })
      .catch(err => {
        const msg = err.response?.data?.detail || 'Verification process failed.';
        setError(msg);
      })
      .finally(() => setVerifying(false));
  };

  const handleRunMitigation = () => {
    if (!verificationReport || !inputText.trim()) return;

    setMitigating(true);
    setError(null);

    api.mitigateHallucinations({
      query_id: queryId,
      original_answer: inputText.trim(),
      document_ids: selectedDocIds,
      claims: verificationReport.claims,
    })
      .then(res => {
        setMitigationResult(res.data);
      })
      .catch(err => {
        const msg = err.response?.data?.detail || 'Mitigation process failed.';
        setError(msg);
      })
      .finally(() => setMitigating(false));
  };

  const getVerdictBadge = (verdict) => {
    switch (verdict) {
      case 'SUPPORTED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-xs">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>SUPPORTED</span>
          </span>
        );
      case 'CONTRADICTED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-50 text-rose-700 border border-rose-200 font-bold text-xs">
            <XCircle className="w-3.5 h-3.5 text-rose-600" />
            <span>CONTRADICTED</span>
          </span>
        );
      case 'INSUFFICIENT_EVIDENCE':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-50 text-amber-700 border border-amber-200 font-bold text-xs">
            <HelpCircle className="w-3.5 h-3.5 text-amber-600" />
            <span>INSUFFICIENT EVIDENCE</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 border border-slate-200 font-bold text-xs">
            <AlertTriangle className="w-3.5 h-3.5 text-slate-500" />
            <span>INCONCLUSIVE</span>
          </span>
        );
    }
  };

  return (
    <div className="space-y-8">
      {/* Title */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Hallucination Detection & Mitigation Engine</h2>
        <p className="text-slate-500 text-sm mt-1">
          Deconstruct generated responses into atomic factual statements, cross-verify against retrieved legal evidence, and synthesize verified revisions.
        </p>
      </div>

      {/* Scope Selector Toolbar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
            Target Verification Corpus
          </label>
          <div className="flex flex-wrap gap-2">
            {documents.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  if (selectedDocIds.includes(d.id)) {
                    if (selectedDocIds.length > 1) setSelectedDocIds(selectedDocIds.filter(id => id !== d.id));
                  } else {
                    setSelectedDocIds([...selectedDocIds, d.id]);
                  }
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                  selectedDocIds.includes(d.id)
                    ? 'bg-blue-50 border-blue-300 text-blue-700'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {d.title}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleRunVerification}
            disabled={verifying || !inputText.trim()}
            className={`px-5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
              verifying || !inputText.trim()
                ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-500/20'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{verifying ? 'Verifying Claims...' : 'Verify Claims Against Evidence'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Split-Screen Workspace: Generated Answer vs Claims Verification */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Text under scrutiny (5 cols) */}
        <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
            <h3 className="font-bold text-slate-900 text-sm">Generated Legal Answer Under Review</h3>
            <span className="text-[11px] text-slate-400 font-mono">Editable</span>
          </div>

          <textarea
            rows={14}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            className="flex-1 w-full p-4 rounded-xl border border-slate-200 text-xs text-slate-800 font-serif leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50/50 resize-y"
            placeholder="Paste AI-generated summary or legal response here..."
          />

          {verificationReport && (
            <div className="mt-4 pt-4 border-t border-slate-100">
              <button
                onClick={handleRunMitigation}
                disabled={mitigating}
                className={`w-full py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 shadow-sm transition-all ${
                  mitigating
                    ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/20'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                <span>{mitigating ? 'Rewriting with Verified Citations...' : 'Mitigate & Prune Hallucinations'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Right Column: Claim-by-Claim Verification Cards (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          {verificationReport ? (
            <>
              {/* Report Metrics Bar */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900">Total Claims:</span>
                  <span className="px-2 py-0.5 rounded bg-slate-100 font-mono font-semibold text-slate-700">
                    {verificationReport.total_claims}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-emerald-700 font-medium">✓ {verificationReport.supported_count} Supported</span>
                  <span className="text-rose-700 font-medium">✗ {verificationReport.contradicted_count} Contradicted</span>
                  <span className="text-amber-700 font-medium">? {verificationReport.insufficient_evidence_count} Insufficient</span>
                </div>
                <div className="text-slate-500">
                  Hallucination Rate: <strong className="text-rose-600">{(verificationReport.hallucination_rate * 100).toFixed(1)}%</strong>
                </div>
              </div>

              {/* Claim Cards List */}
              <div className="space-y-4 max-h-[700px] overflow-y-auto pr-1">
                {verificationReport.claims.map((claim, idx) => (
                  <div key={idx} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
                    {/* Header Verdict & Confidence */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-blue-600">Claim #{idx + 1}</span>
                        {getVerdictBadge(claim.verdict)}
                      </div>
                      <div className="flex items-center gap-3 text-[11px] font-mono text-slate-500">
                        <span>Confidence: <strong className="text-slate-800">{(claim.confidence_score * 100).toFixed(0)}%</strong></span>
                        <span>•</span>
                        <span>Retrieval Score: {(claim.retrieval_score * 100).toFixed(0)}%</span>
                      </div>
                    </div>

                    {/* Factual Claim Text */}
                    <div className="text-xs text-slate-900 font-medium leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-100">
                      "{claim.claim_text}"
                    </div>

                    {/* Rationale */}
                    <div className="text-xs text-slate-600 leading-relaxed">
                      <strong className="text-slate-800">Verification Rationale:</strong> {claim.rationale}
                    </div>

                    {/* Source Evidence Excerpt */}
                    {claim.evidence_text && (
                      <div className="p-3 rounded-xl bg-blue-50/40 border border-blue-100 text-xs">
                        <div className="flex items-center justify-between text-[11px] font-mono text-blue-800 mb-1">
                          <span className="font-semibold">{claim.source_doc_name}</span>
                          <span className="px-2 py-0.5 rounded bg-white border border-blue-200 text-blue-700">
                            Page {claim.source_page}
                          </span>
                        </div>
                        <blockquote className="font-serif italic text-slate-700 leading-relaxed text-[11px]">
                          "...{claim.evidence_text}..."
                        </blockquote>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center text-slate-400 space-y-3 shadow-sm">
              <ShieldAlert className="w-12 h-12 text-slate-300 mx-auto" />
              <h4 className="font-semibold text-slate-700 text-sm">No Claims Verified Yet</h4>
              <p className="text-xs max-w-sm mx-auto leading-relaxed">
                Click "Verify Claims Against Evidence" to deconstruct the text into atomic factual claims and classify entailment.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Mitigation Side-by-Side Comparison Workspace */}
      {mitigationResult && (
        <div className="bg-white p-6 rounded-2xl border border-emerald-200 shadow-md space-y-6">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Sparkles className="w-5 h-5 text-emerald-600" />
            <h3 className="font-bold text-slate-900 text-base">Evidence-Grounded Mitigation & Revision Diff</h3>
            <span className="ml-auto text-xs px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
              Residual Hallucination: {(mitigationResult.reverified_report.hallucination_rate * 100).toFixed(1)}%
            </span>
          </div>

          {/* Change Summary Pill */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed">
            <strong className="text-slate-900 block mb-1">Changes Summary:</strong>
            {mitigationResult.changes_summary}
          </div>

          {/* Side by Side Diffs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Original Answer */}
            <div className="p-5 rounded-xl bg-rose-50/30 border border-rose-200 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-rose-800 pb-2 border-b border-rose-100">
                <span>Original Generated Response</span>
                <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-rose-100">Unmitigated</span>
              </div>
              <p className="text-xs text-slate-800 font-serif leading-relaxed line-through decoration-rose-400">
                {mitigationResult.original_answer}
              </p>
            </div>

            {/* Mitigated Answer */}
            <div className="p-5 rounded-xl bg-emerald-50/40 border border-emerald-200 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-emerald-800 pb-2 border-b border-emerald-100">
                <span>Revised & Grounded Response</span>
                <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-emerald-100">Verified</span>
              </div>
              <p className="text-xs text-slate-900 font-serif leading-relaxed">
                {mitigationResult.mitigated_answer}
              </p>
            </div>
          </div>

          {/* Audit Trail Details */}
          <div className="p-4 rounded-xl bg-slate-900 text-slate-300 text-xs font-mono space-y-1">
            <div className="flex items-center justify-between text-slate-400 pb-1 border-b border-slate-800">
              <span className="flex items-center gap-1.5"><History className="w-3.5 h-3.5" /> Audit Trail Record</span>
              <span>ID: {mitigationResult.audit_trail.mitigation_id}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 text-[11px]">
              <div>Timestamp: <span className="text-white">{mitigationResult.audit_trail.timestamp.slice(0, 19)}</span></div>
              <div>Pruned Claims: <span className="text-rose-400">{mitigationResult.audit_trail.removed_count}</span></div>
              <div>Revised Claims: <span className="text-blue-400">{mitigationResult.audit_trail.revised_count}</span></div>
              <div>Human Counsel Review: <span className="text-amber-400">Required</span></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
