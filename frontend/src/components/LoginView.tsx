import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useJogador } from '../context/JogadorContext';
import { Shield, LogIn, LogOut, RefreshCw, Cloud, CheckCircle2, AlertTriangle, X } from 'lucide-react';

interface LoginViewProps {
  onClose?: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onClose }) => {
  const { usuario, erroAuth, limparErroAuth, loginGoogle, sair } = useAuth();
  const { sincronizando, ultimaSincronizacao, erroSync, sincronizarAgora } = useJogador();
  const [autenticando, setAutenticando] = useState(false);

  const handleFechar = () => {
    limparErroAuth();
    if (onClose) onClose();
  };

  const handleLogin = async () => {
    setAutenticando(true);
    try {
      const ok = await loginGoogle();
      if (ok && onClose) {
        onClose();
      }
    } finally {
      setAutenticando(false);
    }
  };

  const handleLogout = async () => {
    await sair();
    if (onClose) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-3 sm:p-4 bg-black/85 backdrop-blur-md">
      <div className="bg-slate-950 border-2 border-purple-500/60 rounded-3xl w-full max-w-md max-h-[92dvh] overflow-y-auto my-auto p-5 sm:p-8 shadow-[0_0_60px_rgba(168,85,247,0.35)] space-y-5 sm:space-y-6 text-center relative">
        {onClose && (
          <button
            type="button"
            onClick={handleFechar}
            aria-label="Fechar janela de sincronização"
            className="touch-target absolute top-3 right-3 rounded-xl text-slate-400 hover:text-white hover:bg-slate-900 transition-colors cursor-pointer flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div className="w-16 h-16 rounded-2xl bg-purple-500/20 border border-purple-400/50 flex items-center justify-center mx-auto text-purple-300">
          {usuario ? <Cloud className="w-8 h-8 text-emerald-400" /> : <Shield className="w-8 h-8" />}
        </div>

        {usuario ? (
          <>
            <div className="space-y-1.5">
              <h2 className="text-xl sm:text-2xl font-orbitron font-black text-white">
                Conta Cloud Conectada
              </h2>
              <p className="text-xs sm:text-sm text-emerald-300 font-medium break-all">
                {usuario.displayName || 'Caçador'} &bull; {usuario.email}
              </p>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 text-left space-y-2 text-xs">
              <div className="flex items-center justify-between text-slate-300">
                <span className="font-orbitron text-[11px] uppercase text-slate-400">Status</span>
                {sincronizando ? (
                  <span className="text-amber-300 font-bold flex items-center gap-1.5">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Sincronizando...
                  </span>
                ) : erroSync ? (
                  <span className="text-rose-400 font-bold flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Pendente (Modo Local ativo)
                  </span>
                ) : (
                  <span className="text-emerald-400 font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Sincronizado na Nuvem
                  </span>
                )}
              </div>

              {ultimaSincronizacao && (
                <div className="flex items-center justify-between text-slate-400 text-[11px] font-mono">
                  <span>Último envio:</span>
                  <span>
                    {new Date(ultimaSincronizacao).toLocaleDateString()} às{' '}
                    {new Date(ultimaSincronizacao).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              )}

              {erroSync && (
                <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-[11px] break-words">
                  Não foi possível alcançar a nuvem agora. Seus dados continuam salvos localmente e serão reenviados automaticamente.
                </div>
              )}
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={sincronizando}
                onClick={() => void sincronizarAgora()}
                className="w-full py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-orbitron font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <RefreshCw className={`w-4 h-4 ${sincronizando ? 'animate-spin' : ''}`} />
                {sincronizando ? 'Sincronizando...' : 'Sincronizar Agora'}
              </button>

              <button
                type="button"
                onClick={() => void handleLogout()}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-rose-950/50 border border-slate-700 hover:border-rose-500/50 text-slate-300 hover:text-rose-300 font-orbitron font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Desconectar Google (Manter Dados Locais)
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="space-y-2">
              <h2 className="text-xl sm:text-2xl font-orbitron font-black text-white">
                Sincronização Cloud Solo Legends
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Entre com sua conta Google para salvar seu progresso na nuvem e acessá-lo em qualquer navegador ou aparelho.
              </p>
            </div>

            {erroAuth && (
              <div className="bg-rose-500/10 border border-rose-500/40 rounded-xl p-3 text-left text-xs text-rose-300 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{erroAuth}</span>
              </div>
            )}

            <button
              type="button"
              disabled={autenticando}
              onClick={() => void handleLogin()}
              className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-60 text-white font-orbitron font-bold text-sm flex items-center justify-center gap-2.5 shadow-lg shadow-blue-500/25 cursor-pointer transition-all"
            >
              <LogIn className="w-4 h-4" />
              {autenticando ? 'Conectando ao Google...' : 'Entrar com o Google'}
            </button>

            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 text-left space-y-1 text-[11px] text-slate-400 font-mono">
              <span className="text-amber-400 font-bold block">Modo Local-First Ativo</span>
              <span>Você não é obrigado a entrar. Seus treinos locais serão mesclados automaticamente ao conectar.</span>
            </div>

            {onClose && (
              <button
                type="button"
                onClick={handleFechar}
                className="text-xs font-orbitron text-slate-400 hover:text-white underline cursor-pointer"
              >
                Continuar no modo local
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
};
