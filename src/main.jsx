import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import SetupNotice from './pages/SetupNotice';
import { missingConfig } from './config/firebase';
import { AuthProvider } from './contexts/AuthContext';
import { AppProvider } from './contexts/AppContext';
import { LockProvider } from './contexts/LockContext';
import { AppToaster } from './components/ui/Toast';
import './index.css';

const root = ReactDOM.createRoot(document.getElementById('root'));
if (missingConfig.length) {
  root.render(<SetupNotice missing={missingConfig} />);
} else {
  root.render(
    <React.StrictMode>
      <BrowserRouter>
        <AuthProvider>
          <AppProvider>
            <LockProvider>
              <App />
              <AppToaster />
            </LockProvider>
          </AppProvider>
        </AuthProvider>
      </BrowserRouter>
    </React.StrictMode>,
  );
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
  }
}
