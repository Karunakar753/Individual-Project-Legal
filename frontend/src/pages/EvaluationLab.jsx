import React, { useState, useEffect } from 'react';
import {
  FlaskConical,
  Play,
  Download,
  CheckCircle2,
  XCircle,
  HelpCircle,
  BarChart3,
  TrendingUp,
  Cpu,
  Layers,
  FileSpreadsheet,
  AlertCircle,
  Database
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import api from '../services/api';

export default function EvaluationLab() {
  const [running, setRunning] = useState(false);
  const [evalData, setEvalData] = useState(null);
  const [benchmarkInfo, setBenchmarkInfo] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.getBenchmarkInfo().then(res => setBenchmarkInfo(res.data)).catch(console.error);
    // Auto-run evaluation once to populate initial baseline research metrics
    handleRunEvaluation();
  }, []);

  const handleRunEvaluation = () => {
    setRunning(true);
    setError(null);

    api.runEvaluation({
      dataset_name: 'Legal-Bench-Claims-v1',
      sample_size: 30,
      include_baseline_comparison: true
    })
      .then(res => {
        setEvalData(res.data);
      })
      .catch(err => {
        const msg = err.response?.data?.detail || 'Evaluation run failed.';
        setError(msg);
      })
      .finally(() => setRunning(false));
  };

  const handleExportCSV = () => {
    if (!evalData?.sample_predictions) return;

    const rows = [
      ['Claim Text', 'Ground Truth', 'Predicted Verdict', 'Confidence Score', 'Correct?']
    ];

    evalData.sample_predictions.forEach(p => {
      rows.push([
        `"${p.claim_text.replace(/"/g, '""')}"`,
        p.ground_truth,
        p.predicted_verdict,
        p.confidence_score,
        p.is_correct ? 'TRUE' : 'FALSE'
      ]);
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map(e => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'evaluation_experiment_predictions.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const chartData = evalData?.comparison?.map(item => ({
    name: item.framework.replace(' (No RAG)', '').replace(' (Unverified)', '').replace('Proposed Verified RAG + Mitigation', 'Proposed System'),
    'Precision (%)': Math.round(item.precision * 100),
    'Recall (%)': Math.round(item.recall * 100),
    'F1 Score (%)': Math.round(item.f1_score * 100),
    'Accuracy (%)': Math.round(item.accuracy * 100),
  })) || [];

  return (
    <div className="space-y-8">
      {/* Page Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">NLP Research & Evaluation Lab</h2>
          <p className="text-slate-500 text-sm mt-1">
            Empirical validation of claim-level hallucination detection using Scikit-Learn metrics on curated legal test sets.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {evalData && (
            <button
              onClick={handleExportCSV}
              className="px-4 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold rounded-lg shadow-sm flex items-center gap-2"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          )}

          <button
            onClick={handleRunEvaluation}
            disabled={running}
            className={`px-5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 shadow-sm transition-all ${
              running
                ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-500/20'
            }`}
          >
            <Play className={`w-3.5 h-3.5 ${running ? 'animate-spin' : ''}`} />
            <span>{running ? 'Running Evaluation...' : 'Run Benchmark Experiment'}</span>
          </button>
        </div>
      </div>

      {/* Benchmark Info Card */}
      {benchmarkInfo && (
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <span className="font-bold text-slate-900 block">{benchmarkInfo.dataset_name}</span>
              <span className="text-slate-500 text-[11px]">{benchmarkInfo.description}</span>
            </div>
          </div>
          <div className="flex items-center gap-4 font-mono text-[11px] text-slate-600">
            <span>Annotated Claims: <strong className="text-slate-900">{benchmarkInfo.total_claims}</strong></span>
            <span>•</span>
            <span>Classes: <strong className="text-blue-600">{benchmarkInfo.classes?.join(', ')}</strong></span>
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Metric Cards Grid */}
      {evalData && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Overall Accuracy</span>
              <div className="text-3xl font-bold text-slate-900 mt-2">{(evalData.overall_accuracy * 100).toFixed(1)}%</div>
              <span className="text-[11px] text-emerald-600 font-medium">Claim classification score</span>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Precision (Macro)</span>
              <div className="text-3xl font-bold text-slate-900 mt-2">{(evalData.precision_macro * 100).toFixed(1)}%</div>
              <span className="text-[11px] text-blue-600 font-medium">True positive entailment rate</span>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Recall (Macro)</span>
              <div className="text-3xl font-bold text-slate-900 mt-2">{(evalData.recall_macro * 100).toFixed(1)}%</div>
              <span className="text-[11px] text-indigo-600 font-medium">Hallucination discovery sensitivity</span>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">F1-Score (Macro)</span>
              <div className="text-3xl font-bold text-slate-900 mt-2">{(evalData.f1_macro * 100).toFixed(1)}%</div>
              <span className="text-[11px] text-purple-600 font-medium">Harmonic mean balance</span>
            </div>
          </div>

          {/* Comparative Bar Chart & Confusion Matrix */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* 3-Paradigm Comparative Chart (7 cols) */}
            <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Methodology Comparison Across Paradigms</h3>
                <p className="text-xs text-slate-500">Evaluation comparing Baseline LLM, Standard RAG, and Proposed Verified Framework</p>
              </div>

              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="Accuracy (%)" fill="#2563eb" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Precision (%)" fill="#059669" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="F1 Score (%)" fill="#7c3aed" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Confusion Matrix (5 cols) */}
            <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Empirical Confusion Matrix</h3>
                <p className="text-xs text-slate-500">Rows: Ground-Truth | Columns: Predicted</p>
              </div>

              <div className="overflow-x-auto text-xs">
                <table className="w-full text-center border-collapse border border-slate-200">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 font-semibold">
                      <th className="p-2 border border-slate-200 text-left">Actual \ Pred</th>
                      <th className="p-2 border border-slate-200">SUPPORT</th>
                      <th className="p-2 border border-slate-200">CONTRAD</th>
                      <th className="p-2 border border-slate-200">INSUFFIC</th>
                    </tr>
                  </thead>
                  <tbody>
                    {['SUPPORTED', 'CONTRADICTED', 'INSUFFICIENT_EVIDENCE'].map((actualKey) => (
                      <tr key={actualKey} className="hover:bg-slate-50">
                        <td className="p-2.5 border border-slate-200 font-semibold text-slate-700 text-left">
                          {actualKey.slice(0, 7)}
                        </td>
                        {['SUPPORTED', 'CONTRADICTED', 'INSUFFICIENT_EVIDENCE'].map((predKey) => {
                          const val = evalData.confusion_matrix?.[actualKey]?.[predKey] || 0;
                          const isDiag = actualKey === predKey;
                          return (
                            <td
                              key={predKey}
                              className={`p-2.5 border border-slate-200 font-mono font-bold ${
                                isDiag ? 'bg-emerald-50 text-emerald-700' : 'text-slate-600'
                              }`}
                            >
                              {val}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl text-[11px] text-slate-500 leading-relaxed">
                Calculated strictly via scikit-learn's <code className="text-slate-800">confusion_matrix()</code> using ground-truth labeled benchmark pairs.
              </div>
            </div>
          </div>

          {/* Sample Predictions Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-200">
              <h3 className="font-bold text-slate-900 text-base">Test Claims Prediction Audit</h3>
              <p className="text-xs text-slate-500">Individual claim evaluations against ground truth</p>
            </div>

            <div className="overflow-x-auto max-h-96">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider sticky top-0">
                    <th className="p-3.5">Factual Claim Statement</th>
                    <th className="p-3.5">Ground Truth</th>
                    <th className="p-3.5">Predicted</th>
                    <th className="p-3.5">Confidence</th>
                    <th className="p-3.5 text-center">Outcome</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {evalData.sample_predictions.map((p, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3.5 font-medium text-slate-900 max-w-sm">"{p.claim_text}"</td>
                      <td className="p-3.5 font-mono text-slate-600">{p.ground_truth}</td>
                      <td className="p-3.5 font-mono font-bold text-slate-800">{p.predicted_verdict}</td>
                      <td className="p-3.5 font-mono text-slate-500">{(p.confidence_score * 100).toFixed(0)}%</td>
                      <td className="p-3.5 text-center">
                        {p.is_correct ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold text-[10px]">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Match
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-bold text-[10px]">
                            <XCircle className="w-3 h-3 text-rose-600" /> Discrepancy
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
