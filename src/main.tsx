import React from 'react';
import ReactDOM from 'react-dom/client';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { EstimatorPage } from './pages/EstimatorPage';
import 'katex/dist/katex.min.css';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <EstimatorPage />
    </ErrorBoundary>
  </React.StrictMode>,
);
