import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ToastProvider } from './hooks/useToast';
import { AuthProvider } from './hooks/useAuth';
import { SimStateProvider } from './hooks/useSimState';
import { AppRouter } from './routes/AppRouter';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <SimStateProvider>
            <AppRouter />
          </SimStateProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
