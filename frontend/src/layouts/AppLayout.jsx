import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, useLocation, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  FileSpreadsheet,
  MessageSquareQuote,
  ShieldCheck,
  Scale,
  FlaskConical,
  FileBarChart,
  Settings,
  Scale as ScaleIcon,
  ChevronRight,
  Menu,
  X,
  AlertCircle,
  Cpu
} from 'lucide-react';
import api from '../services/api';

const navItems = [
  { name: 'Dashboard', path: '/app/dashboard', icon: LayoutDashboard },
  { name: 'Documents', path: '/app/documents', icon: FileText },
  { name: 'Summarize', path: '/app/summarize', icon: FileSpreadsheet },
  { name: 'Ask Legal AI', path: '/app/chat', icon: MessageSquareQuote },
  { name: 'Hallucination Detection', path: '/app/hallucinations', icon: ShieldCheck },
  { name: 'Document Review', path: '/app/review', icon: Scale },
  { name: 'Evaluation Lab', path: '/app/evaluation', icon: FlaskConical },
  { name: 'Reports', path: '/app/reports', icon: FileBarChart },
  { name: 'Settings', path: '/app/settings', icon: Settings },
];

export default function AppLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [providerInfo, setProviderInfo] = useState({ provider: 'Loading...', demo: true });
  const location = useLocation();

  useEffect(() => {
    api.getHealth()
      .then(res => {
        setProviderInfo({
          provider: res.data.active_provider === 'demo' ? 'Deterministic Demo Mode' : res.data.active_provider.toUpperCase(),
          demo: res.data.demo_mode
        });
      })
      .catch(() => {
        setProviderInfo({ provider: 'Local Standalone', demo: true });
      });
  }, []);

  const currentTitle = navItems.find(item => location.pathname.startsWith(item.path))?.name || 'Legal RAG Workspace';

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 font-sans overflow-hidden">
      {/* Mobile menu backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-950/60 z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-slate-900 text-slate-100 flex flex-col transition-transform duration-200 ease-in-out border-r border-slate-800 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-600/30">
              <ScaleIcon className="w-5 h-5" />
            </div>
            <div>
              <span className="font-semibold text-base tracking-tight text-white block leading-tight">Legal RAG</span>
              <span className="text-[11px] text-blue-400 font-mono">Verifier & Mitigator</span>
            </div>
          </Link>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.name}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Provider Status Pill in sidebar footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/40">
          <div className="flex items-center gap-2 mb-2">
            <Cpu className="w-3.5 h-3.5 text-blue-400" />
            <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">Engine Status</span>
          </div>
          <div className="p-2.5 bg-slate-900 rounded-md border border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400">Provider:</span>
              <span className="text-xs font-medium text-emerald-400 truncate max-w-[110px]" title={providerInfo.provider}>
                {providerInfo.provider}
              </span>
            </div>
            <div className="flex items-center justify-between mt-1 pt-1 border-t border-slate-800/80">
              <span className="text-[11px] text-slate-500">Vector Store:</span>
              <span className="text-[11px] font-mono text-slate-400">ChromaDB HNSW</span>
            </div>
          </div>
          <p className="mt-2 text-[10px] text-slate-500 text-center leading-tight">
            Academic Research Prototype • Not Legal Advice
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 lg:px-8 flex items-center justify-between shrink-0 shadow-sm">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-semibold text-slate-900">{currentTitle}</h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-2 px-3 py-1 bg-amber-50 border border-amber-200 rounded-full text-xs text-amber-800 font-medium">
              <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
              <span>Grounded Legal RAG</span>
            </div>
            <Link
              to="/"
              className="text-xs font-medium text-slate-600 hover:text-blue-600 px-3 py-1.5 rounded-md hover:bg-slate-100 transition-colors"
            >
              Landing Page
            </Link>
          </div>
        </header>

        {/* Scrollable Page Body */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-8 bg-slate-50">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
