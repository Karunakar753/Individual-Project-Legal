import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Upload,
  FileText,
  FileSpreadsheet,
  MessageSquareQuote,
  Trash2,
  Eye,
  AlertTriangle,
  CheckCircle,
  FileCheck,
  Search,
  X,
  ExternalLink,
  Layers,
  ChevronRight,
  RefreshCw
} from 'lucide-react';
import api from '../services/api';

export default function Documents() {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [uploadSuccess, setUploadSuccess] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modal for viewing document details and chunks
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);

  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = () => {
    setLoading(true);
    api.listDocuments()
      .then(res => {
        setDocuments(res.data);
      })
      .catch(err => {
        console.error('Failed to list documents:', err);
      })
      .finally(() => setLoading(false));
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFileUpload(e.target.files[0]);
    }
  };

  const handleFileUpload = (file) => {
    setUploadError(null);
    setUploadSuccess(null);

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setUploadError('Invalid file type: Only text-based legal PDF documents are supported.');
      return;
    }

    if (file.size > 25 * 1024 * 1024) {
      setUploadError('File size exceeds the 25MB limit.');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    api.uploadDocument(formData)
      .then(res => {
        setUploadSuccess(`Successfully processed "${res.data.filename}". Indexed ${res.data.chunk_count} chunks into ChromaDB.`);
        fetchDocuments();
      })
      .catch(err => {
        const msg = err.response?.data?.detail || 'Failed to upload and process document.';
        setUploadError(msg);
      })
      .finally(() => {
        setUploading(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      });
  };

  const handleDelete = (docId, filename) => {
    if (!window.confirm(`Are you sure you want to delete "${filename}" and its vector index?`)) return;

    api.deleteDocument(docId)
      .then(() => {
        setDocuments(documents.filter(d => d.id !== docId));
      })
      .catch(err => {
        alert('Failed to delete document: ' + (err.response?.data?.detail || err.message));
      });
  };

  const handleViewDetails = (docId) => {
    setModalLoading(true);
    setSelectedDoc(null);
    api.getDocument(docId)
      .then(res => {
        setSelectedDoc(res.data);
      })
      .catch(err => {
        alert('Failed to load document details: ' + (err.response?.data?.detail || err.message));
      })
      .finally(() => setModalLoading(false));
  };

  const filteredDocs = documents.filter(d =>
    d.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    d.original_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    d.doc_type.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Legal Document Management</h2>
          <p className="text-slate-500 text-sm mt-1">
            Upload PDFs to extract text with page preservation and index into persistent ChromaDB storage.
          </p>
        </div>
        <div className="self-start md:self-auto flex items-center gap-2">
          <Link
            to="/app/chat"
            className="px-3.5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-500 rounded-lg flex items-center gap-1.5 shadow-sm"
          >
            <MessageSquareQuote className="w-3.5 h-3.5" />
            <span>Ask Legal AI</span>
          </Link>
          <button
            onClick={fetchDocuments}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 flex items-center gap-1.5 shadow-sm"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Drag & Drop Upload Card */}
      <div
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all bg-white ${
          dragActive
            ? 'border-blue-500 bg-blue-50/50'
            : 'border-slate-300 hover:border-slate-400'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf"
          onChange={handleFileInputChange}
          className="hidden"
          id="pdf-upload-input"
        />

        <div className="max-w-md mx-auto space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 mx-auto flex items-center justify-center shadow-sm">
            <Upload className="w-7 h-7" />
          </div>

          <div>
            <h3 className="font-semibold text-slate-900 text-base">
              {uploading ? 'Processing and Indexing Document...' : 'Upload Legal PDF Document'}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Drag and drop your court judgments, commercial agreements, or legal notices here. Max 25MB.
            </p>
          </div>

          <label
            htmlFor="pdf-upload-input"
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all cursor-pointer ${
              uploading
                ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-500/20'
            }`}
          >
            {uploading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Extracting Text & Vectors...</span>
              </>
            ) : (
              <>
                <FileText className="w-4 h-4" />
                <span>Browse Files</span>
              </>
            )}
          </label>
        </div>

        {uploadError && (
          <div className="mt-4 max-w-md mx-auto p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2 text-left">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{uploadError}</span>
          </div>
        )}

        {uploadSuccess && (
          <div className="mt-4 max-w-md mx-auto p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2 text-left">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{uploadSuccess}</span>
          </div>
        )}
      </div>

      {/* Document Library Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-slate-900 text-base">Indexed Documents</h3>
            <span className="text-xs px-2.5 py-0.5 bg-slate-100 rounded-full text-slate-600 font-medium">
              {filteredDocs.length} files
            </span>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search documents..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-400 text-sm animate-pulse">
            Loading indexed documents...
          </div>
        ) : filteredDocs.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-sm">
            No matching documents found. Upload a legal PDF to begin.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                  <th className="p-4">Document Title</th>
                  <th className="p-4">Type</th>
                  <th className="p-4">Pages / Chunks</th>
                  <th className="p-4">OCR Status</th>
                  <th className="p-4">File Size</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDocs.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-4">
                      <div className="font-semibold text-slate-900 text-sm">{doc.title}</div>
                      <div className="text-slate-500 text-[11px] font-mono mt-0.5">{doc.original_name}</div>
                    </td>
                    <td className="p-4">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium capitalize">
                        {doc.doc_type}
                      </span>
                    </td>
                    <td className="p-4 text-slate-700">
                      <div><strong className="text-slate-900">{doc.page_count}</strong> pages</div>
                      <div className="text-slate-500 text-[11px]">{doc.chunk_count} indexed chunks</div>
                    </td>
                    <td className="p-4">
                      {doc.is_scanned ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 font-medium">
                          <AlertTriangle className="w-3 h-3 text-amber-600" />
                          <span>Scanned (OCR Req)</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                          <FileCheck className="w-3 h-3 text-emerald-600" />
                          <span>Text Extracted</span>
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-slate-500 font-mono">
                      {(doc.file_size_bytes / 1024).toFixed(1)} KB
                    </td>
                    <td className="p-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to={`/app/summarize?docId=${doc.id}`}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-blue-700 hover:text-blue-800 hover:bg-blue-50 transition-colors"
                          title="Summarize Document"
                        >
                          <FileSpreadsheet className="w-4 h-4" />
                          <span>Summarize</span>
                        </Link>
                        <button
                          onClick={() => handleViewDetails(doc.id)}
                          className="p-1.5 rounded-lg text-slate-600 hover:text-blue-600 hover:bg-slate-100 transition-colors"
                          title="View Extracted Chunks"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(doc.id, doc.original_name)}
                          className="p-1.5 rounded-lg text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Delete Document"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Document Chunks Viewer Modal */}
      {(selectedDoc || modalLoading) && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  {modalLoading ? 'Loading Document Details...' : selectedDoc?.title}
                </h3>
                {selectedDoc && (
                  <p className="text-xs text-slate-500 font-mono mt-0.5">
                    {selectedDoc.original_name} • {selectedDoc.chunks?.length} Chunks Preserving Page Numbers
                  </p>
                )}
              </div>
              <button
                onClick={() => setSelectedDoc(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {modalLoading ? (
                <div className="p-12 text-center text-slate-400">Loading document text...</div>
              ) : selectedDoc?.chunks && selectedDoc.chunks.length > 0 ? (
                selectedDoc.chunks.map((c) => (
                  <div key={c.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="flex items-center justify-between text-xs text-slate-500 font-mono mb-2 pb-2 border-b border-slate-200">
                      <span className="font-semibold text-blue-600">Chunk #{c.chunk_index + 1}</span>
                      <span className="bg-white px-2 py-0.5 rounded border border-slate-200">
                        Source Page: {c.page_number}
                      </span>
                    </div>
                    <p className="text-xs text-slate-800 leading-relaxed font-serif whitespace-pre-wrap">
                      {c.text}
                    </p>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-slate-400">No chunks available.</div>
              )}
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                onClick={() => setSelectedDoc(null)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
