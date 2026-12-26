import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { I18nProvider } from '@/i18n/I18nContext';
import { AuthProvider } from '@/features/auth/AuthContext';
import { registerServiceWorker } from '@/lib/registerSW';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <I18nProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </I18nProvider>
    </ErrorBoundary>
  </StrictMode>
);

registerServiceWorker();
