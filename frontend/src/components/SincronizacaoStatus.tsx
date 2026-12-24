import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Cloud, CloudOff, RefreshCw, AlertTriangle } from 'lucide-react';

interface SincronizacaoStatusProps {
  sincronizando?: boolean;
  erroSync?: string | null;
  onClickLogin?: () => void;
}

export const SincronizacaoStatus: React.FC<SincronizacaoStatusProps> = ({
  sincronizando = false,
  erroSync = null,
  onClickLogin,
}) => {
  const { usuario } = useAuth();

  if (!usuario) {
    return (
      <button
        type="button"
        onClick={onClickLogin}
        className="px-2.5 sm:px-3 py-1.5 min-h-[44px] min-w-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-orbitron flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        aria-label="Entrar com Google e sincronizar na nuvem"
        title="Clique para entrar com Google e sincronizar na nuvem"
      >
        <CloudOff className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        <span className="hidden sm:inline">Modo Local</span>
      </button>
    );
  }

  if (sincronizando) {
    return (
      <button
        type="button"
        onClick={onClickLogin}
        className="px-2.5 sm:px-3 py-1.5 min-h-[44px] min-w-[44px] rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/35 text-amber-300 text-xs font-orbitron flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        aria-label="Sincronizando dados com a nuvem"
        title="Sincronizando dados com a nuvem..."
      >
        <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-400 shrink-0" />
        <span className="hidden sm:inline">Sincronizando...</span>
      </button>
    );
  }

  if (erroSync) {
    return (
      <button
        type="button"
        onClick={onClickLogin}
        className="px-2.5 sm:px-3 py-1.5 min-h-[44px] min-w-[44px] rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-orbitron flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        aria-label="Erro na sincronização em nuvem. Clique para gerenciar ou tentar novamente."
        title="Erro na sincronização em nuvem. Clique para gerenciar ou tentar novamente."
      >
        <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
        <span className="hidden sm:inline">Erro Sync</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClickLogin}
      className="px-2.5 sm:px-3 py-1.5 min-h-[44px] min-w-[44px] rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/35 text-emerald-300 text-xs font-orbitron flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
      aria-label={`Conectado como ${usuario.email || usuario.displayName || 'Caçador'}. Clique para gerenciar conta e sincronização.`}
      title={`Conectado como ${usuario.email || usuario.displayName || 'Caçador'}. Clique para gerenciar conta e sincronização.`}
    >
      <Cloud className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
      <span className="hidden sm:inline">Sincronizado</span>
    </button>
  );
};
