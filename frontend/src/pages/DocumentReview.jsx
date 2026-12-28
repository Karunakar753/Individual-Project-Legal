import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Scale,
  FileText,
  AlertTriangle,
  Clock,
  DollarSign,
  ShieldAlert,
  Search,
  CheckCircle,
  HelpCircle,
  Sparkles,
  Info
} from 'lucide-react';
import api from '../services/api';

export default function DocumentReview() {
  const [searchParams] = useSearchParams();
  const initialDocId = searchParams.get('docId') || '';

  const [documents, setDocuments] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState(initialDocId);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [reviewData, setReviewData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.listDocuments().then(res => {
      setDocuments(res.data);
      if (!selectedDocId && res.data.length > 0) {
        setSelectedDocId(res.data[0].id);
      }
    }).finally(() => setLoadingDocs(false));
  }, []);

  const handleRunReview = () => {
    if (!selectedDocId) return;

    setAnalyzing(true);
    setError(null);
    setReviewData(null);

    api.reviewDocument({
      document_id: selectedDocId,
    })
      .then(res => {
        setReviewData(res.data);
      })
      .catch(err => {
        const msg = err.response?.data?.detail || 'Document review failed.';
        setError(msg);
      })
      .finally(() => setAnalyzing(false));
  };

  const getRiskBadge = (risk) => {
    if (risk.includes('High')) {
      return (
        <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 font-semibold text-[10px]">
          {risk}
        </span>
      );
    } else if (risk.includes('Medium')) {
      return (
        <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 font-semibold text-[10px]">
          {risk}
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-semibold text-[10px]">
        {risk}
      </span>
    );
  };

  return (
    <div className="space-y-8">
      {/* Page Title */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Legal Document Review & Clause Audit</h2>
        <p className="text-slate-500 text-sm mt-1">
          Automated extraction of liability caps, covenants, deadlines, financial amounts, and contract anomalies.
        </p>
      </div>

      {/* Document Selection Toolbar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex-1 max-w-xl">
          <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
            Select Legal Document for Detailed Review
          </label>
          <select
            value={selectedDocId}
            onChange={(e) => setSelectedDocId(e.target.value)}
            disabled={loadingDocs || analyzing}
            className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 font-medium"
          >
            {documents.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title} ({d.original_name} • {d.doc_type})
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={handleRunReview}
          disabled={!selectedDocId || analyzing}
          className={`self-end sm:self-auto px-6 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 shadow-sm transition-all ${
            analyzing
              ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
              : 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-500/20'
          }`}
        >
          <Scale className="w-4 h-4" />
          <span>{analyzing ? 'Scanning Clauses & Obligations...' : 'Run Automated Review'}</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Review Analysis Results */}
      {reviewData && (
        <div className="space-y-6">
          {/* Human Review Notice Banner */}
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-3">
            <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="leading-relaxed font-medium">
              {reviewData.human_review_notice}
            </div>
          </div>

          {/* Inconsistencies & Red Flags */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex items-center gap-2 text-rose-800 font-bold text-sm">
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              <span>Inconsistencies & Anomaly Red Flags</span>
            </div>
            <div className="space-y-2">
              {reviewData.inconsistencies_and_red_flags.map((item, idx) => (
                <div key={idx} className="p-3.5 rounded-xl bg-rose-50/40 border border-rose-100 text-xs text-rose-950 leading-relaxed flex items-start gap-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-600 mt-1.5 shrink-0" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Extracted Core Clauses Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-200">
              <h3 className="font-bold text-slate-900 text-base">Key Operative Clauses</h3>
              <p className="text-xs text-slate-500 mt-0.5">Identified contractual mechanisms and review recommendations</p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                    <th className="p-4">Clause Type</th>
                    <th className="p-4">Source Page</th>
                    <th className="p-4">Risk Flag</th>
                    <th className="p-4">Verbatim Excerpt</th>
                    <th className="p-4">Recommendation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reviewData.extracted_clauses.map((c, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-4 font-semibold text-slate-900">{c.clause_type}</td>
                      <td className="p-4 font-mono text-slate-600">p. {c.page_number}</td>
                      <td className="p-4">{getRiskBadge(c.risk_level)}</td>
                      <td className="p-4 font-serif text-slate-700 italic max-w-xs">{c.clause_text}</td>
                      <td className="p-4 text-slate-600 max-w-xs leading-relaxed">{c.recommendation}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Deadlines and Monetary Amounts Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Deadlines & Obligations */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-slate-800 font-bold text-sm">
                <Clock className="w-4 h-4 text-indigo-600" />
                <span>Deadlines & Timeframes</span>
              </div>
              <div className="space-y-2">
                {reviewData.deadlines_and_obligations.length > 0 ? (
                  reviewData.deadlines_and_obligations.map((d, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className="font-semibold text-indigo-700">{d.deadline_date}</span>
                        <span className="text-slate-500">Page {d.page_number} • {d.party_responsible}</span>
                      </div>
                      <p className="text-slate-700 text-[11px] leading-relaxed">{d.obligation}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400 italic">No specific deadline timeframes identified.</p>
                )}
              </div>
            </div>

            {/* Monetary Values */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-slate-800 font-bold text-sm">
                <DollarSign className="w-4 h-4 text-emerald-600" />
                <span>Financial Commitments & Amounts</span>
              </div>
              <div className="space-y-2">
                {reviewData.monetary_amounts.length > 0 ? (
                  reviewData.monetary_amounts.map((m, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-emerald-50/30 border border-emerald-100 text-xs space-y-1">
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className="font-bold text-emerald-800">{m.currency}{m.amount}</span>
                        <span className="text-slate-500">Page {m.page_number}</span>
                      </div>
                      <p className="text-slate-700 text-[11px] leading-relaxed font-serif">{m.context}</p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400 italic">No financial commitment amounts found.</p>
                )}
              </div>
            </div>
          </div>

          {/* Missing Standard Provisions */}
          {reviewData.missing_provisions.length > 0 && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-slate-800 font-bold text-sm">
                <HelpCircle className="w-4 h-4 text-amber-600" />
                <span>Potentially Missing Standard Covenants</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {reviewData.missing_provisions.map((item, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-amber-50/40 border border-amber-100 text-xs text-amber-900">
                    {item}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
