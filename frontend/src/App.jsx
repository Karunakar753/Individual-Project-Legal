import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import LandingPage from './pages/LandingPage';
import AppLayout from './layouts/AppLayout';
import Dashboard from './pages/Dashboard';
import Documents from './pages/Documents';
import Summarize from './pages/Summarize';
import AskLegalAI from './pages/AskLegalAI';
import HallucinationDetection from './pages/HallucinationDetection';
import DocumentReview from './pages/DocumentReview';
import EvaluationLab from './pages/EvaluationLab';
import Reports from './pages/Reports';
import Settings from './pages/Settings';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Landing Page */}
        <Route path="/" element={<LandingPage />} />

        {/* Application Workspace Routes */}
        <Route path="/app" element={<AppLayout />}>
          <Route index element={<Navigate to="/app/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="documents" element={<Documents />} />
          <Route path="summarize" element={<Summarize />} />
          <Route path="chat" element={<AskLegalAI />} />
          <Route path="hallucinations" element={<HallucinationDetection />} />
          <Route path="review" element={<DocumentReview />} />
          <Route path="evaluation" element={<EvaluationLab />} />
          <Route path="reports" element={<Reports />} />
          <Route path="settings" element={<Settings />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
