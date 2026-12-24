import React from 'react';

type Props = { children: React.ReactNode };
type State = { hasError: boolean; message: string };

const CHAVE_ERRO = 'solo_legends_ultimo_erro';

export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: unknown): State {
    const message = error instanceof Error ? error.message : String(error);
    return { hasError: true, message };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo) {
    try {
      const payload = {
        em: new Date().toISOString(),
        mensagem: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack?.slice(0, 2000) : undefined,
        componente: info.componentStack?.slice(0, 2000),
      };
      localStorage.setItem(CHAVE_ERRO, JSON.stringify(payload));
    } catch {
      // sem armazenamento
    }
    console.error('SoloLegends ErrorBoundary:', error, info);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleCopy = async () => {
    try {
      const raw = localStorage.getItem(CHAVE_ERRO) || this.state.message;
      await navigator.clipboard.writeText(raw);
    } catch {
      // ignore
    }
  };

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="min-h-screen bg-[#090d16] text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-slate-900 border border-red-500/30 rounded-2xl p-6 space-y-4">
          <h1 className="text-lg font-bold text-red-300">Ocorreu um erro no app</h1>
          <p className="text-sm text-slate-300">
            Seus dados locais foram preservados. Tente recarregar. Se persistir, copie o diagnóstico e reporte.
          </p>
          <pre className="text-xs text-slate-400 bg-slate-950 border border-slate-800 rounded-lg p-3 overflow-auto max-h-40 whitespace-pre-wrap">
            {this.state.message || 'Erro desconhecido'}
          </pre>
          <div className="flex gap-3 flex-wrap">
            <button onClick={this.handleReload} className="px-4 py-2 min-h-[44px] rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm">
              Recarregar app
            </button>
            <button onClick={this.handleCopy} className="px-4 py-2 min-h-[44px] rounded-xl bg-slate-800 border border-slate-700 text-slate-200 text-sm">
              Copiar diagnóstico
            </button>
          </div>
        </div>
      </div>
    );
  }
}
