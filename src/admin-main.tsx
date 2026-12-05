import { createRoot } from 'react-dom/client';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AdminDashboard } from './components/AdminDashboard';
import './index.css';

createRoot(document.getElementById('admin-root')!).render(
  <ErrorBoundary>
    <AdminDashboard />
  </ErrorBoundary>
);
