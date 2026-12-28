import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

const client = axios.create({
  baseURL: API_BASE,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const api = {
  // Health & Stats
  getHealth: () => client.get('/health'),
  getAnalytics: () => client.get('/analytics/overview'),

  // Documents
  listDocuments: () => client.get('/documents'),
  getDocument: (id) => client.get(`/documents/${id}`),
  uploadDocument: (formData) => client.post('/documents/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 120000,
  }),
  deleteDocument: (id) => client.delete(`/documents/${id}`),
  summarizeDocument: (id, data = {}) => client.post(`/documents/${id}/summarize`, {
    ...data,
    document_id: id,
  }),

  // RAG Q&A
  askQuestion: (data) => client.post('/chat/ask', data),

  // Hallucination Detection & Mitigation
  verifyText: (data) => client.post('/hallucination/verify', data),
  mitigateHallucinations: (data) => client.post('/hallucination/mitigate', data),

  // Legal Document Review
  reviewDocument: (data) => client.post('/review/analyze', data),

  // Evaluation Lab
  runEvaluation: (data = {}) => client.post('/evaluation/run', data),
  getBenchmarkInfo: () => client.get('/evaluation/benchmark'),

  // Reports
  exportPDFReport: (data) => client.post('/reports/generate-pdf', data, { responseType: 'blob' }),
  exportCSVReport: (data) => client.post('/reports/generate-csv', data, { responseType: 'blob' }),

  // Settings
  getProviderSettings: () => client.get('/settings/providers'),
  updateProviderSettings: (data) => client.post('/settings/update', data),
};

export default api;
