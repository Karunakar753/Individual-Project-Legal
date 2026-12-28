import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MessageSquareQuote,
  Send,
  FileText,
  ShieldCheck,
  CheckCircle,
  XCircle,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  Sparkles,
  BookOpen,
  ArrowRight,
  Clock,
  AlertTriangle
} from 'lucide-react';
import api from '../services/api';

export default function AskLegalAI() {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState([]);
  const [selectedDocIds, setSelectedDocIds] = useState([]);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState(null);
  const [error, setError] = useState(null);
  
  // Settings toggle
  const [showSettings, setShowSettings] = useState(false);
  const [topK, setTopK] = useState(4);
  const [temperature, setTemperature] = useState(0.2);
  const [expandedCitation, setExpandedCitation] = useState(null);

  useEffect(() => {
    api.listDocuments()
      .then(res => {
        setDocuments(res.data);
        if (res.data.length > 0) {
          setSelectedDocIds([res.data[0].id]);
        }
      })
      .catch(err => {
        console.error('Failed to load documents:', err);
      });
  }, []);

  const handleDocToggle = (docId) => {
    if (selectedDocIds.includes(docId)) {
      if (selectedDocIds.length > 1) {
        setSelectedDocIds(selectedDocIds.filter(id => id !== docId));
      }
    } else {
      setSelectedDocIds([...selectedDocIds, docId]);
    }
  };

  const handleAsk = (e) => {
    e.preventDefault();
    if (!question.trim()) return;

    setLoading(true);
    setError(null);
    setResponse(null);

    api.askQuestion({
      question: question.trim(),
      document_ids: selectedDocIds,
      top_k: topK,
      temperature: temperature,
      verify_hallucinations: true
    })
      .then(res => {
        setResponse(res.data);
      })
      .catch(err => {
        const msg = err.response?.data?.detail || 'Failed to generate grounded answer.';
        setError(msg);
      })
      .finally(() => setLoading(false));
  };

  const handleNavigateToVerification = () => {
    if (!response) return;
    // Store in sessionStorage or navigate with state
    navigate('/app/hallucinations', {
      state: {
        text: response.raw_answer,
        document_ids: selectedDocIds,
        preloaded_report: response.verification_report,
        query_id: response.query_id
      }
    });
  };

  return (
    <div className="space-y-8">
      {/* Page Title */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Legal Question Answering with RAG</h2>
        <p className="text-slate-500 text-sm mt-1">
          Ask questions against indexed legal documents with evidence retrieval and automated claim verification.
        </p>
      </div>

      {/* Main Q&A Form Card */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        {/* Document Selection Multi-Filter */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-2 uppercase tracking-wider">
            Scope Query to Document(s):
          </label>
          <div className="flex flex-wrap gap-2">
            {documents.map((d) => {
              const selected = selectedDocIds.includes(d.id);
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => handleDocToggle(d.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 border ${
                    selected
                      ? 'bg-blue-50 border-blue-300 text-blue-700 shadow-sm'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate max-w-[200px]">{d.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Question Prompt Input */}
        <form onSubmit={handleAsk} className="space-y-3">
          <div className="relative">
            <textarea
              rows={3}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g. Under what circumstances and notice period can the agreement be terminated without cause?"
              className="w-full p-4 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 placeholder:text-slate-400 bg-slate-50/50"
            />
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => setShowSettings(!showSettings)}
              className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-slate-100"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Retrieval Parameters {showSettings ? '▲' : '▼'}</span>
            </button>

            <button
              type="submit"
              disabled={loading || !question.trim()}
              className={`px-6 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
                loading || !question.trim()
                  ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-500/20'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>{loading ? 'Retrieving Evidence & Answering...' : 'Ask Legal AI'}</span>
            </button>
          </div>

          {/* Collapsible Retrieval Settings */}
          {showSettings && (
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-slate-600 font-medium mb-1">
                  Retrieval Top-K Passages: <span className="font-mono text-blue-600">{topK}</span>
                </label>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={topK}
                  onChange={(e) => setTopK(parseInt(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-medium mb-1">
                  Temperature: <span className="font-mono text-blue-600">{temperature}</span>
                </label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={temperature}
                  onChange={(e) => setTemperature(parseFloat(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </div>
            </div>
          )}
        </form>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Answer & Evidence Workspace */}
      {response && (
        <div className="space-y-6">
          {/* Answer Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span className="font-semibold text-slate-900 text-sm">Grounded Legal Answer</span>
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-500 font-mono">
                <span>Provider: {response.provider_used}</span>
                <span>•</span>
                <span>Latency: {response.latency_ms} ms</span>
              </div>
            </div>

            <div className="text-sm text-slate-800 leading-relaxed font-serif whitespace-pre-wrap">
              {response.raw_answer}
            </div>

            {/* Hallucination Summary Bar */}
            {response.verification_report && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-semibold text-slate-900 text-xs block">Automated Claim Verification</span>
                    <span className="text-[11px] text-slate-500">
                      {response.verification_report.supported_count} Supported • {response.verification_report.contradicted_count} Contradicted • {response.verification_report.insufficient_evidence_count} Insufficient
                    </span>
                  </div>
                </div>

                <button
                  onClick={handleNavigateToVerification}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-sm transition-all self-start sm:self-auto"
                >
                  <span>Detailed Claim Audit & Mitigation</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Citations & Evidence Panel */}
          {response.citations && response.citations.length > 0 && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center gap-2 text-slate-800 font-bold text-sm">
                <BookOpen className="w-4 h-4 text-blue-600" />
                <span>Retrieved Evidence Passages ({response.citations.length})</span>
              </div>

              <div className="space-y-3">
                {response.citations.map((c, idx) => {
                  const isExpanded = expandedCitation === idx;
                  return (
                    <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50/70 overflow-hidden text-xs">
                      <div
                        onClick={() => setExpandedCitation(isExpanded ? null : idx)}
                        className="p-3.5 flex items-center justify-between cursor-pointer hover:bg-slate-100/70 transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-blue-600 text-white font-mono font-semibold text-[10px]">
                            Page {c.page_number}
                          </span>
                          <span className="font-semibold text-slate-900 truncate max-w-sm">
                            {c.document_name}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-slate-500 text-[11px] font-mono">
                            Semantic Relevance: {(c.retrieval_score * 100).toFixed(0)}%
                          </span>
                          {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="p-4 bg-white border-t border-slate-200 font-serif leading-relaxed text-slate-700 whitespace-pre-wrap">
                          {c.text_excerpt}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Disclaimer */}
          <div className="p-4 rounded-xl bg-slate-100 border border-slate-200 text-slate-500 text-[11px] leading-relaxed">
            {response.disclaimer}
          </div>
        </div>
      )}
    </div>
  );
}
