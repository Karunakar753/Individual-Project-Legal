import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  FileSpreadsheet,
  FileText,
  Users,
  Calendar,
  AlertCircle,
  Quote,
  Clock,
  Printer,
  ChevronDown,
  Sparkles,
  Layers,
  CheckCircle,
  Bookmark
} from 'lucide-react';
import api from '../services/api';

export default function Summarize() {
  const [searchParams] = useSearchParams();
  const initialDocId = searchParams.get('docId') || '';

  const [documents, setDocuments] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState(initialDocId);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [summaryData, setSummaryData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.listDocuments()
      .then(res => {
        setDocuments(res.data);
        if (!selectedDocId && res.data.length > 0) {
          setSelectedDocId(res.data[0].id);
        }
      })
      .catch(err => {
        console.error('Failed to load documents:', err);
      })
      .finally(() => setLoadingDocs(false));
  }, []);

  const handleGenerateSummary = () => {
    if (!selectedDocId) return;

    setGenerating(true);
    setError(null);
    setSummaryData(null);

    api.summarizeDocument(selectedDocId)
      .then(res => {
        setSummaryData(res.data);
      })
      .catch(err => {
        const msg = err.response?.data?.detail || 'Failed to synthesize legal summary.';
        setError(msg);
      })
      .finally(() => setGenerating(false));
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Legal Document Summarization</h2>
          <p className="text-slate-500 text-sm mt-1">
            Synthesize executive summaries, clause covenants, key dates, and exact page-referenced quotations.
          </p>
        </div>
        {summaryData && (
          <button
            onClick={handlePrint}
            className="self-start md:self-auto px-4 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold rounded-lg shadow-sm flex items-center gap-2"
          >
            <Printer className="w-4 h-4" />
            <span>Print / Save Summary</span>
          </button>
        )}
      </div>

      {/* Document Selection Toolbar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex-1 max-w-xl">
          <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wider">
            Select Legal Document for Structured Synthesis
          </label>
          <select
            value={selectedDocId}
            onChange={(e) => setSelectedDocId(e.target.value)}
            disabled={loadingDocs || generating}
            className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 font-medium"
          >
            {documents.map((d) => (
              <option key={d.id} value={d.id}>
                {d.title} ({d.original_name} • {d.page_count} pages)
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={handleGenerateSummary}
          disabled={!selectedDocId || generating}
          className={`self-end sm:self-auto px-6 py-2.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-2 shadow-sm ${
            generating
              ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
              : 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-500/20'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>{generating ? 'Analyzing Document Passages...' : 'Synthesize Legal Summary'}</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Summary Content Workspace */}
      {summaryData && (
        <div className="space-y-6 print:space-y-4">
          {/* Executive Summary Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-2 mb-3 pb-2 border-b border-slate-100">
              <Bookmark className="w-4 h-4 text-blue-600" />
              <h3 className="font-bold text-slate-900 text-base">Executive Summary</h3>
              <span className="ml-auto text-[11px] font-mono uppercase px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                {summaryData.doc_type}
              </span>
            </div>
            <p className="text-sm text-slate-800 leading-relaxed font-serif">
              {summaryData.executive_summary}
            </p>
          </div>

          {/* Grid of Key Metadata & Legal Issues */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Parties & Entities */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center gap-2 mb-3 text-slate-700 font-semibold text-xs uppercase tracking-wider">
                <Users className="w-4 h-4 text-indigo-600" />
                <span>Identified Parties & Entities</span>
              </div>
              <ul className="space-y-2 text-xs text-slate-800">
                {summaryData.parties_and_entities.length > 0 ? (
                  summaryData.parties_and_entities.map((p, idx) => (
                    <li key={idx} className="flex items-start gap-2 p-2 rounded-lg bg-slate-50 border border-slate-100">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 mt-1.5 shrink-0" />
                      <span className="font-medium">{p}</span>
                    </li>
                  ))
                ) : (
                  <li className="text-slate-400 italic">No formal party entities detected.</li>
                )}
              </ul>
            </div>

            {/* Key Facts & Dates */}
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center gap-2 mb-3 text-slate-700 font-semibold text-xs uppercase tracking-wider">
                <Calendar className="w-4 h-4 text-emerald-600" />
                <span>Key Facts & Recorded Dates</span>
              </div>
              <ul className="space-y-2 text-xs text-slate-800">
                {summaryData.key_facts_and_dates.length > 0 ? (
                  summaryData.key_facts_and_dates.map((f, idx) => (
                    <li key={idx} className="flex items-start gap-2 p-2 rounded-lg bg-slate-50 border border-slate-100">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))
                ) : (
                  <li className="text-slate-400 italic">No specific chronological dates identified.</li>
                )}
              </ul>
            </div>
          </div>

          {/* Legal Issues & Findings */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center gap-2 mb-3 text-slate-700 font-semibold text-xs uppercase tracking-wider">
                <AlertCircle className="w-4 h-4 text-amber-600" />
                <span>Legal Issues & Covenants</span>
              </div>
              <ul className="space-y-2 text-xs text-slate-800">
                {summaryData.legal_issues_identified.map((issue, idx) => (
                  <li key={idx} className="flex items-start gap-2 p-2.5 rounded-lg bg-amber-50/50 border border-amber-100">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-600 mt-1.5 shrink-0" />
                    <span>{issue}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center gap-2 mb-3 text-slate-700 font-semibold text-xs uppercase tracking-wider">
                <CheckCircle className="w-4 h-4 text-blue-600" />
                <span>Arguments & Text-Backed Findings</span>
              </div>
              <ul className="space-y-2 text-xs text-slate-800">
                {summaryData.arguments_and_findings.map((af, idx) => (
                  <li key={idx} className="flex items-start gap-2 p-2.5 rounded-lg bg-blue-50/50 border border-blue-100">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-600 mt-1.5 shrink-0" />
                    <span>{af}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Important Clauses & Deadlines */}
          {summaryData.important_clauses_and_deadlines.length > 0 && (
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center gap-2 mb-3 text-slate-700 font-semibold text-xs uppercase tracking-wider">
                <Clock className="w-4 h-4 text-purple-600" />
                <span>Operative Obligations & Statutory Deadlines</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {summaryData.important_clauses_and_deadlines.map((item, idx) => (
                  <div key={idx} className="p-3 rounded-lg bg-purple-50/40 border border-purple-100 text-xs text-slate-800 font-mono leading-relaxed">
                    {item}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Key Quotations with Page References */}
          {summaryData.key_quotations.length > 0 && (
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex items-center gap-2 mb-3 text-slate-700 font-semibold text-xs uppercase tracking-wider">
                <Quote className="w-4 h-4 text-blue-600" />
                <span>Verbatim Text Quotations with Source Pages</span>
              </div>
              <div className="space-y-3">
                {summaryData.key_quotations.map((q, idx) => (
                  <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                    <div className="flex items-center justify-between font-mono text-[11px] text-blue-600 mb-1">
                      <span>Source Excerpt #{idx + 1}</span>
                      <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700 font-semibold">
                        Page {q.page_number}
                      </span>
                    </div>
                    <blockquote className="font-serif italic text-slate-800 text-sm leading-relaxed my-2 pl-3 border-l-2 border-blue-500">
                      {q.quote}
                    </blockquote>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Disclaimer Footer */}
          <div className="p-4 rounded-xl bg-slate-100 border border-slate-200 text-slate-500 text-[11px] leading-relaxed">
            {summaryData.disclaimer}
          </div>
        </div>
      )}
    </div>
  );
}
