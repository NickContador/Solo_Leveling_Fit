import React from 'react';
import {
  Activity,
  Dumbbell,
  ShieldAlert,
  Trophy,
  Settings,
  Terminal,
  TrendingUp,
  Swords,
  Bug,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useJogador } from '../context/JogadorContext';
import { PWAInstallButton } from './PWAInstallButton';
import { SincronizacaoStatus } from './SincronizacaoStatus';

interface NavbarProps {
  paginaAtual: string;
  setPaginaAtual: (p: string) => void;
  onOpenLogin: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ paginaAtual, setPaginaAtual, onOpenLogin }) => {
  const { sessaoAtiva, audioManager, sincronizando, erroSync } = useJogador();
  const somMutado = audioManager.isMuted;

  const navItems = [
    { id: 'painel', label: 'Status Caçador', icon: <Activity className="w-4 h-4" /> },
    {
      id: 'treinos',
      label: sessaoAtiva ? 'Treino Ativo' : 'Missões & Portais',
      icon: <Dumbbell className="w-4 h-4" />,
      hasBadge: !!sessaoAtiva,
    },
    { id: 'duelos', label: 'Duelos Rank', icon: <Swords className="w-4 h-4" /> },
    { id: 'bestiario', label: 'Bestiário', icon: <Bug className="w-4 h-4" /> },
    { id: 'evolucao', label: 'Evolução Rank', icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'seguranca', label: 'CTF Bounties', icon: <ShieldAlert className="w-4 h-4" /> },
    { id: 'conquistas', label: 'Conquistas', icon: <Trophy className="w-4 h-4" /> },
    { id: 'ajustes', label: 'Ajustes', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="sticky top-0 z-40 bg-slate-950/95 backdrop-blur-md shadow-md">
      {/* Desktop & Mobile Top Header */}
      <header className="border-b border-slate-800 px-3 sm:px-6 py-2.5 sm:py-3 transition-colors">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-4">
          {/* Brand Logo */}
          <div
            onClick={() => setPaginaAtual('painel')}
            className="flex items-center gap-2 sm:gap-3 cursor-pointer min-w-0"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center text-amber-400 shadow-lg shadow-amber-400/10 shrink-0">
              <Terminal className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="font-black text-sm sm:text-lg tracking-wide truncate font-orbitron text-amber-400">
                  SOLO LEGENDS
                </span>
                <span className="hidden xs:inline-block text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border shrink-0 bg-amber-400/10 text-amber-400 border-amber-400/30 font-orbitron">
                  Hunter RPG
                </span>
              </div>
              <span className="hidden sm:block text-[10px] text-slate-400 font-mono truncate">
                Gamified Hunter &amp; Fitness Core
              </span>
            </div>
          </div>

          {/* Center Navigation Bar (Desktop) */}
          <nav className="hidden lg:flex items-center gap-1 bg-slate-900/90 border border-slate-800 p-1.5 rounded-2xl">
            {navItems.map(item => {
              const ativo = paginaAtual === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setPaginaAtual(item.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer relative ${
                    ativo
                      ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/20 font-orbitron'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {'hasBadge' in item && item.hasBadge && (
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping absolute -top-1 -right-1" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Audio Mute + Sync Status + PWA Install */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <SincronizacaoStatus
              sincronizando={sincronizando}
              erroSync={erroSync}
              onClickLogin={onOpenLogin}
            />
            <button
              type="button"
              data-testid="global-mute-toggle"
              onClick={audioManager.toggleMute}
              aria-pressed={somMutado}
              className={`min-h-[40px] min-w-[40px] sm:min-h-[42px] px-2.5 sm:px-3 py-1.5 rounded-xl border transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                somMutado
                  ? 'bg-rose-500/15 border-rose-500/40 text-rose-300 hover:bg-rose-500/25'
                  : 'bg-slate-900 border-slate-800 text-slate-200 hover:text-white hover:border-slate-700'
              }`}
              aria-label={somMutado ? 'Ativar áudio do sistema' : 'Silenciar áudio do sistema'}
              title={somMutado ? 'Áudio silenciado (clique para ativar)' : 'Áudio ativo (clique para silenciar)'}
            >
              {somMutado ? (
                <VolumeX className="w-4 h-4 text-rose-400 shrink-0" />
              ) : (
                <Volume2 className="w-4 h-4 text-emerald-400 shrink-0" />
              )}
              <span className="hidden sm:inline text-[11px] font-orbitron font-bold">
                {somMutado ? 'Mudo' : 'Som'}
              </span>
            </button>
            <div className="hidden sm:block">
              <PWAInstallButton compact />
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Submenu Bar (Scrollable for phones & tablets, unified in sticky header) */}
      <nav
        aria-label="Navegação Mobile"
        className="lg:hidden bg-slate-950/95 border-b border-slate-800/80 px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar snap-x"
      >
        {navItems.map(item => {
          const ativo = paginaAtual === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setPaginaAtual(item.id)}
              className={`snap-start flex items-center gap-1.5 px-3 py-2 min-h-[36px] rounded-xl text-xs font-bold whitespace-nowrap transition-all shrink-0 ${
                ativo
                  ? 'bg-amber-400 text-slate-950 font-orbitron'
                  : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
              {'hasBadge' in item && item.hasBadge && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
};
