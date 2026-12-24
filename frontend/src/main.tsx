import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import { registrarAtualizacoesAutomaticas } from './services/appUpdate';
import './index.css';

// Migra dados existentes e mantém o estado em sincronia a cada atualização do app/PWA.
registrarAtualizacoesAutomaticas();

// Suporta o fallback de rotas do GitHub Pages (404.html -> ?redirect=...).
try {
  const params = new URLSearchParams(window.location.search);
  const redirect = params.get('redirect');
  if (redirect && redirect.startsWith('/')) {
    const base = import.meta.env.BASE_URL.replace(/\/$/, '');
    window.history.replaceState(null, '', `${base}${redirect}`);
  }
} catch {
  // mantém a rota atual se a URL for inválida
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
