import React, { useState, useEffect } from 'react';
import {
  FileBarChart,
  Download,
  FileText,
  Printer,
  ShieldCheck,
  CheckCircle,
  AlertTriangle,
  History,
  FileSpreadsheet
} from 'lucide-react';
import api from '../services/api';

export default function Reports() {
  const [documents, setDocuments] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState('');
  const [queryText, setQueryText] = useState('Comprehensive Legal Compliance & Grounding Audit');
  const [rawAnswer, setRawAnswer] = useState(
    'Either party may terminate the agreement upon thirty (30) days written notice. Provider cumulative aggregate liability is capped at $300,000 maximum. Payment is due within 30 days.'
  );
  const [mitigatedAnswer, setMitigatedAnswer] = useState(
    'Either party may terminate the agreement upon thirty (30) days written notice (Ref: p. 3). Provider cumulative liability is capped at $300,000 maximum (Ref: p. 3). Payment is due within 30 days.'
  );
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadingCsv, setDownloadingCsv] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.listDocuments().then(res => {
      setDocuments(res.data);
      if (res.data.length > 0) {
        setSelectedDocId(res.data[0].id);
      }
    });
  }, []);

  const sampleClaims = [
    {
      claim_text: 'Either party may terminate the agreement without cause upon thirty (30) days written notice.',
      verdict: 'SUPPORTED',
      confidence_score: 0.94,
      retrieval_score: 0.88,
      source_doc_name: 'Master_Services_Agreement.pdf',
      source_page: 3,
      evidence_text: 'Section 9.2: Either party may terminate this Agreement at any time without cause by providing at least thirty (30) days prior written notice.',
      rationale: 'Factual predicates directly confirmed by Section 9.2 text on page 3.',
      verification_method: 'nli_entailment'
    },
    {
      claim_text: 'Provider cumulative liability is capped at $300,000 maximum.',
      verdict: 'SUPPORTED',
      confidence_score: 0.92,
      retrieval_score: 0.85,
      source_doc_name: 'Master_Services_Agreement.pdf',
      source_page: 3,
      evidence_text: 'Section 12: In no event shall either party aggregate cumulative liability exceed the total fees paid ($300,000 maximum).',
      rationale: 'Liability limitation confirmed on page 3.',
      verification_method: 'nli_entailment'
    }
  ];

  const handleDownloadPDF = () => {
    setDownloadingPdf(true);
    setError(null);

    const docName = documents.find(d => d.id === selectedDocId)?.title || 'Legal Document';

    api.exportPDFReport({
      document_title: docName,
      query_text: queryText,
      raw_answer: rawAnswer,
      mitigated_answer: mitigatedAnswer,
      provider_used: 'Legal RAG Verifier Engine',
      hallucination_rate: 0.05,
      claims: sampleClaims
    })
      .then(res => {
        const blob = new Blob([res.data], { type: 'application/pdf' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `legal_rag_audit_report_${Date.now()}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      })
      .catch(err => {
        setError('Failed to download PDF report. ' + (err.message || ''));
      })
      .finally(() => setDownloadingPdf(false));
  };

  const handleDownloadCSV = () => {
    setDownloadingCsv(true);
    setError(null);

    api.exportCSVReport({
      claims: sampleClaims
    })
      .then(res => {
        const blob = new Blob([res.data], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `claims_verification_data_${Date.now()}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      })
      .catch(err => {
        setError('Failed to download CSV report. ' + (err.message || ''));
      })
      .finally(() => setDownloadingCsv(false));
  };

  return (
    <div className="space-y-8">
      {/* Page Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Audit Reports & Data Export</h2>
          <p className="text-slate-500 text-sm mt-1">
            Export verifiable audit reports in PDF format and claim verification records in CSV format.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleDownloadCSV}
            disabled={downloadingCsv}
            className="px-4 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold rounded-lg shadow-sm flex items-center gap-2"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>{downloadingCsv ? 'Exporting CSV...' : 'Download Claims CSV'}</span>
          </button>

          <button
            onClick={handleDownloadPDF}
            disabled={downloadingPdf}
            className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg shadow-sm flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>{downloadingPdf ? 'Generating PDF...' : 'Download Audit Report PDF'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Report Configuration & Preview */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
        <h3 className="font-bold text-slate-900 text-base pb-3 border-b border-slate-100">
          Report Parameters & Live Preview
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block text-slate-600 font-semibold mb-1 uppercase tracking-wider text-[11px]">
              Target Legal Document
            </label>
            <select
              value={selectedDocId}
              onChange={(e) => setSelectedDocId(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50"
            >
              {documents.map(d => (
                <option key={d.id} value={d.id}>{d.title}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-slate-600 font-semibold mb-1 uppercase tracking-wider text-[11px]">
              Query / Audit Objective
            </label>
            <input
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50"
            />
          </div>
        </div>

        {/* Live Document Preview Box */}
        <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
          <div className="text-center pb-4 border-b border-slate-200">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest font-mono">
              OFFICIAL AUDIT REPORT PREVIEW
            </span>
            <h4 className="text-lg font-bold text-slate-900 mt-1">LEGAL RAG AUDIT & HALLUCINATION REPORT</h4>
            <p className="text-xs text-slate-500">Automated Evidence Verification, Grounding & Mitigation Analysis</p>
          </div>

          {/* Side by Side Preview */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-white border border-slate-200">
              <span className="font-bold text-slate-700 block mb-1">Generated Response:</span>
              <p className="font-serif text-slate-800 leading-relaxed">{rawAnswer}</p>
            </div>
            <div className="p-4 rounded-xl bg-emerald-50/50 border border-emerald-200">
              <span className="font-bold text-emerald-800 block mb-1">Mitigated Response:</span>
              <p className="font-serif text-slate-900 leading-relaxed">{mitigatedAnswer}</p>
            </div>
          </div>

          {/* Sample Claim Audit Table */}
          <div className="overflow-x-auto text-xs">
            <table className="w-full text-left border-collapse bg-white rounded-xl overflow-hidden border border-slate-200">
              <thead>
                <tr className="bg-slate-100 text-slate-700 font-semibold">
                  <th className="p-3">Claim</th>
                  <th className="p-3">Verdict</th>
                  <th className="p-3">Confidence</th>
                  <th className="p-3">Citation & Excerpt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sampleClaims.map((c, i) => (
                  <tr key={i}>
                    <td className="p-3 font-medium text-slate-900">{c.claim_text}</td>
                    <td className="p-3 text-emerald-700 font-bold">{c.verdict}</td>
                    <td className="p-3 font-mono">{(c.confidence_score * 100).toFixed(0)}%</td>
                    <td className="p-3 text-slate-600 font-serif italic text-[11px]">
                      p. {c.source_page}: {c.evidence_text}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="text-[10px] text-slate-400 text-center pt-2">
            Automated Report Generated by Legal RAG Engine • ReportLab Formatted Export • Not Legal Advice
          </div>
        </div>
      </div>
    </div>
  );
}
