import React from 'react';
import { Link } from 'react-router-dom';
import {
  Scale,
  ShieldCheck,
  FileSpreadsheet,
  MessageSquareQuote,
  Cpu,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Database,
  Search,
  BookOpen,
  FileText
} from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans">
      {/* Navigation */}
      <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-lg text-white tracking-tight">Legal RAG</span>
              <span className="text-xs text-blue-400 block font-mono">Hallucination Detection & Mitigation</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Link
              to="/app/dashboard"
              className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium text-sm transition-all shadow-md shadow-blue-600/30 flex items-center gap-2"
            >
              <span>Launch Workspace</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-24 pb-20 px-6 max-w-7xl mx-auto text-center flex-1">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-950/70 border border-blue-800/80 text-blue-300 text-xs font-semibold uppercase tracking-wider mb-8">
          <ShieldCheck className="w-4 h-4 text-blue-400" />
          <span>Factual Entailment & Grounding Engine for Legal NLP</span>
        </div>

        <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-white max-w-4xl mx-auto leading-tight">
          Hallucination Detection & Mitigation in Legal Text via{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-300 to-sky-400">
            Retrieval-Augmented Generation
          </span>
        </h1>

        <p className="mt-6 text-lg md:text-xl text-slate-300 max-w-3xl mx-auto leading-relaxed">
          Ground AI-generated legal summaries and Q&A responses in verified source documents.
          Deconstruct text into atomic factual claims, detect contradicted and unsupported assertions,
          and automatically synthesize evidence-grounded revisions with exact page citations.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <Link
            to="/app/documents"
            className="px-8 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-base transition-all shadow-lg shadow-blue-600/30 flex items-center gap-2"
          >
            <span>Analyze a Legal Document</span>
            <ArrowRight className="w-5 h-5" />
          </Link>
          <Link
            to="/app/evaluation"
            className="px-8 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-base transition-all"
          >
            Explore Evaluation Lab
          </Link>
        </div>

        {/* Responsible AI Disclaimer Banner */}
        <div className="mt-12 max-w-3xl mx-auto p-4 rounded-xl bg-slate-950/60 border border-slate-800 text-left flex items-start gap-3.5 text-xs text-slate-400">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <strong className="text-slate-200 font-medium block">Responsible AI & Legal Disclaimer:</strong>
            This software is an AI research and decision-support prototype designed to analyze court judgments, contracts, and legal notices.
            It does <strong className="text-amber-300">not</strong> provide formal legal advice, guarantee absolute legal accuracy, or substitute for the counsel of a licensed attorney.
          </div>
        </div>
      </section>

      {/* Core Features Grid */}
      <section className="py-20 bg-slate-950/60 border-t border-slate-800 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl font-bold text-white tracking-tight">Comprehensive Legal AI Capabilities</h2>
            <p className="mt-3 text-slate-400 text-sm">
              Designed specifically for text-based court decisions, commercial agreements, notices, and statutory instruments.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Card 1 */}
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all">
              <div className="w-12 h-12 rounded-xl bg-blue-950/70 border border-blue-800/60 flex items-center justify-center text-blue-400 mb-5">
                <FileSpreadsheet className="w-6 h-6" />
              </div>
              <h3 className="font-semibold text-white text-base mb-2">Legal Summarization</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Executive and section-by-section summaries, key facts, identified parties, core issues, and obligations with exact page references.
              </p>
            </div>

            {/* Card 2 */}
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all">
              <div className="w-12 h-12 rounded-xl bg-emerald-950/70 border border-emerald-800/60 flex items-center justify-center text-emerald-400 mb-5">
                <MessageSquareQuote className="w-6 h-6" />
              </div>
              <h3 className="font-semibold text-white text-base mb-2">Grounded Legal Q&A</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Natural-language querying powered by semantic ChromaDB retrieval. Rejects ungrounded queries when evidence is insufficient.
              </p>
            </div>

            {/* Card 3 */}
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all">
              <div className="w-12 h-12 rounded-xl bg-rose-950/70 border border-rose-800/60 flex items-center justify-center text-rose-400 mb-5">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="font-semibold text-white text-base mb-2">Hallucination Engine</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Decomposes text into atomic claims and verifies each claim against retrieved evidence, classifying them into Supported, Contradicted, or Insufficient.
              </p>
            </div>

            {/* Card 4 */}
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all">
              <div className="w-12 h-12 rounded-xl bg-purple-950/70 border border-purple-800/60 flex items-center justify-center text-purple-400 mb-5">
                <Scale className="w-6 h-6" />
              </div>
              <h3 className="font-semibold text-white text-base mb-2">Contract & Case Review</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Automated extraction of indemnities, liability caps, deadlines, financial amounts, and detection of internal contradictions.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Methodology & Workflow Section */}
      <section className="py-20 px-6 max-w-7xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="text-3xl font-bold text-white tracking-tight">The Verification & Mitigation Pipeline</h2>
          <p className="mt-3 text-slate-400 text-sm">
            How our framework prevents and eliminates hallucinations in high-stakes legal workflows.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {[
            { step: '01', title: 'PDF Ingestion', desc: 'PyMuPDF text extraction preserving page boundaries & scanned detection.' },
            { step: '02', title: 'ChromaDB Indexing', desc: 'Semantic chunking with persistent vector storage in cosine HNSW space.' },
            { step: '03', title: 'RAG Generation', desc: 'Evidence-prompted answer generation with prompt injection protection.' },
            { step: '04', title: 'Claim NLI Check', desc: 'Atomic claim segmentation, evidence cross-checking, and 4-way classification.' },
            { step: '05', title: 'Mitigation Diff', desc: 'Pruning ungrounded claims and rewriting with verified citations.' },
          ].map((item, idx) => (
            <div key={idx} className="p-5 rounded-xl bg-slate-900/80 border border-slate-800 relative">
              <span className="text-xs font-mono font-bold text-blue-400 block mb-2">{item.step}</span>
              <h4 className="font-semibold text-white text-sm mb-1">{item.title}</h4>
              <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Technology Stack Section */}
      <section className="py-16 bg-slate-950 border-t border-slate-800 px-6">
        <div className="max-w-7xl mx-auto text-center">
          <h3 className="text-xl font-bold text-white mb-8">Production Technology Stack</h3>
          <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-slate-300 font-medium">
            <span className="px-4 py-2 rounded-lg bg-slate-900 border border-slate-800">React 18 + Vite</span>
            <span className="px-4 py-2 rounded-lg bg-slate-900 border border-slate-800">Tailwind CSS</span>
            <span className="px-4 py-2 rounded-lg bg-slate-900 border border-slate-800">FastAPI & Python 3.12</span>
            <span className="px-4 py-2 rounded-lg bg-slate-900 border border-slate-800">PyMuPDF (fitz)</span>
            <span className="px-4 py-2 rounded-lg bg-slate-900 border border-slate-800">ChromaDB Persistent Store</span>
            <span className="px-4 py-2 rounded-lg bg-slate-900 border border-slate-800">Scikit-Learn Evaluation</span>
            <span className="px-4 py-2 rounded-lg bg-slate-900 border border-slate-800">Google Gemini & OpenAI</span>
            <span className="px-4 py-2 rounded-lg bg-slate-900 border border-slate-800">ReportLab PDF Engine</span>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-slate-800 bg-slate-950 px-6 text-center text-xs text-slate-500">
        <p>Legal RAG Hallucination Detection & Mitigation Framework • Built for Academic & Engineering Excellence</p>
      </footer>
    </div>
  );
}
