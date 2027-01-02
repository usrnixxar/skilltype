import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { LoadingScreen } from './components/Loading';
const AdminPage = React.lazy(() => import('./admin/AdminPage'));
import { CompetitionProvider } from './context/CompetitionContext';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    {window.location.pathname.replace(/\/$/, '') === '/admin'
      ? <React.Suspense fallback={<LoadingScreen label="Loading Admin…" late={false} />}><AdminPage /></React.Suspense>
      : <CompetitionProvider><App /></CompetitionProvider>}
  </React.StrictMode>
);
