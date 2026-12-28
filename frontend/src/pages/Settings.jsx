import React, { useState, useEffect } from 'react';
import {
  Settings as SettingsIcon,
  Cpu,
  Key,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  Eye,
  EyeOff,
  Save,
  RefreshCw,
  Layers,
  Database
} from 'lucide-react';
import api from '../services/api';

export default function Settings() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settingsData, setSettingsData] = useState(null);
  
  // Form state
  const [defaultProvider, setDefaultProvider] = useState('demo');
  const [geminiKey, setGeminiKey] = useState('');
  const [geminiModel, setGeminiModel] = useState('gemini-1.5-pro');
  const [openaiKey, setOpenAIKey] = useState('');
  const [openaiModel, setOpenAIModel] = useState('gpt-4o-mini');
  const [topK, setTopK] = useState(5);
  const [chunkSize, setChunkSize] = useState(800);
  const [chunkOverlap, setChunkOverlap] = useState(150);
  const [confidenceThreshold, setConfidenceThreshold] = useState(0.65);
  const [demoMode, setDemoMode] = useState(true);

  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [showOpenAIKey, setShowOpenAIKey] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = () => {
    setLoading(true);
    api.getProviderSettings()
      .then(res => {
        const d = res.data;
        setSettingsData(d);
        setDefaultProvider(d.current_provider);
        setGeminiModel(d.gemini_model);
        setOpenAIModel(d.openai_model);
        setTopK(d.top_k);
        setChunkSize(d.chunk_size);
        setChunkOverlap(d.chunk_overlap);
        setConfidenceThreshold(d.confidence_threshold);
        setDemoMode(d.demo_mode);
      })
      .catch(err => {
        console.error('Failed to load settings:', err);
      })
      .finally(() => setLoading(false));
  };

  const handleSave = (e) => {
    e.preventDefault();
    setSaving(true);
    setStatusMessage(null);

    api.updateProviderSettings({
      default_provider: defaultProvider,
      gemini_api_key: geminiKey,
      gemini_model: geminiModel,
      openai_api_key: openaiKey,
      openai_model: openaiModel,
      top_k: topK,
      chunk_size: chunkSize,
      chunk_overlap: chunkOverlap,
      confidence_threshold: confidenceThreshold,
      demo_mode: demoMode
    })
      .then(res => {
        setStatusMessage({ type: 'success', text: 'Settings updated successfully.' });
        fetchSettings();
      })
      .catch(err => {
        setStatusMessage({ type: 'error', text: err.response?.data?.detail || 'Failed to update settings.' });
      })
      .finally(() => setSaving(false));
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-400">Loading system settings...</div>;
  }

  return (
    <div className="space-y-8 max-w-4xl">
      {/* Page Title */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">System & Provider Configuration</h2>
        <p className="text-slate-500 text-sm mt-1">
          Configure active LLM generation providers, embedding vector models, and hallucination verification thresholds.
        </p>
      </div>

      {statusMessage && (
        <div
          className={`p-4 rounded-xl text-xs flex items-center gap-2 ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border border-rose-200 text-rose-800'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Provider Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {settingsData?.providers?.map((p) => {
          const isHealthy = p.status === 'healthy';
          return (
            <div key={p.name} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900 text-sm capitalize">{p.name} Provider</span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold uppercase ${
                    isHealthy
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}
                >
                  {isHealthy ? 'Available' : 'Key Required'}
                </span>
              </div>
              <p className="text-slate-500 text-xs">
                {p.name === 'demo'
                  ? 'Local deterministic engine (offline safe)'
                  : isHealthy
                  ? 'Configured and ready'
                  : 'Requires API key configuration'}
              </p>
            </div>
          );
        })}
      </div>

      {/* Settings Form */}
      <form onSubmit={handleSave} className="space-y-6">
        {/* Provider Selection */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h3 className="font-bold text-slate-900 text-sm pb-2 border-b border-slate-100 flex items-center gap-2">
            <Cpu className="w-4 h-4 text-blue-600" />
            <span>Active LLM Provider</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { id: 'demo', label: 'Deterministic Demo Engine', desc: 'Runs 100% locally with zero external API dependencies' },
              { id: 'gemini', label: 'Google Gemini API', desc: 'Gemini 1.5 Pro with long-context legal synthesis' },
              { id: 'openai', label: 'OpenAI API', desc: 'GPT-4o / GPT-4o-mini structured reasoning' },
            ].map(item => (
              <label
                key={item.id}
                className={`p-4 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${
                  defaultProvider === item.id
                    ? 'border-blue-500 bg-blue-50/40 text-blue-900 ring-2 ring-blue-500/20'
                    : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold text-xs">{item.label}</span>
                  <input
                    type="radio"
                    name="provider"
                    value={item.id}
                    checked={defaultProvider === item.id}
                    onChange={(e) => setDefaultProvider(e.target.value)}
                    className="accent-blue-600"
                  />
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">{item.desc}</p>
              </label>
            ))}
          </div>
        </div>

        {/* API Credentials */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h3 className="font-bold text-slate-900 text-sm pb-2 border-b border-slate-100 flex items-center gap-2">
            <Key className="w-4 h-4 text-indigo-600" />
            <span>API Credentials (Optional - Stored in Runtime/Environment)</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {/* Gemini */}
            <div className="space-y-2">
              <label className="block text-slate-700 font-semibold">Google Gemini API Key</label>
              <div className="relative">
                <input
                  type={showGeminiKey ? 'text' : 'password'}
                  placeholder="AIzaSy..."
                  value={geminiKey}
                  onChange={(e) => setGeminiKey(e.target.value)}
                  className="w-full p-2.5 pr-10 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowGeminiKey(!showGeminiKey)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  {showGeminiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <div className="mt-1">
                <label className="text-[11px] text-slate-500 block mb-1">Model Selection</label>
                <select
                  value={geminiModel}
                  onChange={(e) => setGeminiModel(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-200 bg-slate-50"
                >
                  <option value="gemini-1.5-pro">gemini-1.5-pro</option>
                  <option value="gemini-1.5-flash">gemini-1.5-flash</option>
                  <option value="gemini-1.0-pro">gemini-1.0-pro</option>
                </select>
              </div>
            </div>

            {/* OpenAI */}
            <div className="space-y-2">
              <label className="block text-slate-700 font-semibold">OpenAI API Key</label>
              <div className="relative">
                <input
                  type={showOpenAIKey ? 'text' : 'password'}
                  placeholder="sk-proj-..."
                  value={openaiKey}
                  onChange={(e) => setOpenAIKey(e.target.value)}
                  className="w-full p-2.5 pr-10 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowOpenAIKey(!showOpenAIKey)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  {showOpenAIKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <div className="mt-1">
                <label className="text-[11px] text-slate-500 block mb-1">Model Selection</label>
                <select
                  value={openaiModel}
                  onChange={(e) => setOpenAIModel(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-200 bg-slate-50"
                >
                  <option value="gpt-4o-mini">gpt-4o-mini</option>
                  <option value="gpt-4o">gpt-4o</option>
                  <option value="gpt-3.5-turbo">gpt-3.5-turbo</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* RAG & Verification Parameters */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <h3 className="font-bold text-slate-900 text-sm pb-2 border-b border-slate-100 flex items-center gap-2">
            <Sliders className="w-4 h-4 text-emerald-600" />
            <span>RAG Chunking & Verification Parameters</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-slate-700">Top-K Retrieval Passages</span>
                <span className="font-mono text-blue-600">{topK}</span>
              </div>
              <input
                type="range"
                min="1"
                max="10"
                value={topK}
                onChange={(e) => setTopK(parseInt(e.target.value))}
                className="w-full accent-blue-600"
              />
              <p className="text-[11px] text-slate-400 mt-1">Number of source chunks supplied to RAG prompt.</p>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-slate-700">Verification Confidence Threshold</span>
                <span className="font-mono text-emerald-600">{(confidenceThreshold * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0.4"
                max="0.95"
                step="0.05"
                value={confidenceThreshold}
                onChange={(e) => setConfidenceThreshold(parseFloat(e.target.value))}
                className="w-full accent-emerald-600"
              />
              <p className="text-[11px] text-slate-400 mt-1">Minimum entailment threshold to mark claim Supported.</p>
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-slate-700">Chunk Size (Characters)</span>
                <span className="font-mono text-slate-800">{chunkSize}</span>
              </div>
              <input
                type="range"
                min="400"
                max="2000"
                step="100"
                value={chunkSize}
                onChange={(e) => setChunkSize(parseInt(e.target.value))}
                className="w-full accent-slate-800"
              />
            </div>

            <div>
              <div className="flex justify-between mb-1">
                <span className="font-semibold text-slate-700">Chunk Overlap (Characters)</span>
                <span className="font-mono text-slate-800">{chunkOverlap}</span>
              </div>
              <input
                type="range"
                min="50"
                max="400"
                step="25"
                value={chunkOverlap}
                onChange={(e) => setChunkOverlap(parseInt(e.target.value))}
                className="w-full accent-slate-800"
              />
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl shadow-md shadow-blue-500/20 flex items-center gap-2 transition-all"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving Settings...' : 'Save Configuration'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
