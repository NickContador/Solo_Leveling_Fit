import React, { useState } from 'react';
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
  Layers,
  HelpCircle,
  Menu,
  X,
  BookOpen,
  Calculator,
  Scale,
  RefreshCcw,
} from 'lucide-react';
import { useJogador } from '../context/JogadorContext';
import { useScreenProfile } from '../context/ScreenProfileContext';
import { PWAInstallButton } from './PWAInstallButton';
import { SincronizacaoStatus } from './SincronizacaoStatus';

interface NavbarProps {
  paginaAtual: string;
  setPaginaAtual: (p: string) => void;
  onOpenLogin: () => void;
}

interface NavItem {
  id: string;
  label: string;
  shortLabel?: string;
  icon: React.ReactNode;
  hasBadge?: boolean;
}

const PRIMARY_ITEMS: NavItem[] = [
  { id: 'painel', label: 'Status Caçador', shortLabel: 'Status', icon: <Activity className="w-4 h-4" /> },
  {
    id: 'treinos',
    label: 'Missões & Portais',
    shortLabel: 'Treino',
    icon: <Dumbbell className="w-4 h-4" />,
  },
  { id: 'rotinas', label: 'Rotinas', shortLabel: 'Rotinas', icon: <Layers className="w-4 h-4" /> },
  { id: 'evolucao', label: 'Evolução Rank', shortLabel: 'Evolução', icon: <TrendingUp className="w-4 h-4" /> },
  { id: 'ajustes', label: 'Ajustes', shortLabel: 'Ajustes', icon: <Settings className="w-4 h-4" /> },
];

const MORE_ITEMS: NavItem[] = [
  { id: 'duelos', label: 'Duelos Rank', icon: <Swords className="w-4 h-4" /> },
  { id: 'bestiario', label: 'Bestiário', icon: <Bug className="w-4 h-4" /> },
  { id: 'seguranca', label: 'CTF Bounties', icon: <ShieldAlert className="w-4 h-4" /> },
  { id: 'conquistas', label: 'Conquistas', icon: <Trophy className="w-4 h-4" /> },
  { id: 'exercicios', label: 'Exercícios', icon: <BookOpen className="w-4 h-4" /> },
  { id: '1rm', label: 'Calculadora 1RM', icon: <Calculator className="w-4 h-4" /> },
  { id: 'medidas', label: 'Medidas Corporais', icon: <Scale className="w-4 h-4" /> },
  { id: 'sincronizar', label: 'Sincronizar Ficha', icon: <RefreshCcw className="w-4 h-4" /> },
  { id: 'sobre', label: 'Sobre & Apoio', icon: <Terminal className="w-4 h-4" /> },
];

export const Navbar: React.FC<NavbarProps> = ({ paginaAtual, setPaginaAtual, onOpenLogin }) => {
  const { sessaoAtiva, audioManager, sincronizando, erroSync } = useJogador();
  const { profile, guideOpen, toggleGuide } = useScreenProfile();
  const [moreOpen, setMoreOpen] = useState(false);
  const somMutado = audioManager.isMuted;

  const navItems: NavItem[] = [
    PRIMARY_ITEMS[0],
    {
      ...PRIMARY_ITEMS[1],
      label: sessaoAtiva ? 'Treino Ativo' : 'Missões & Portais',
      hasBadge: !!sessaoAtiva,
    },
    PRIMARY_ITEMS[2],
    PRIMARY_ITEMS[3],
    { id: 'duelos', label: 'Duelos Rank', icon: <Swords className="w-4 h-4" /> },
    { id: 'bestiario', label: 'Bestiário', icon: <Bug className="w-4 h-4" /> },
    { id: 'seguranca', label: 'CTF Bounties', icon: <ShieldAlert className="w-4 h-4" /> },
    { id: 'conquistas', label: 'Conquistas', icon: <Trophy className="w-4 h-4" /> },
    PRIMARY_ITEMS[4],
  ];
  const allTopItems: NavItem[] = [
    ...navItems,
    ...MORE_ITEMS.filter(item => !navItems.some(nav => nav.id === item.id)),
  ];

  const selectPage = (id: string) => {
    setPaginaAtual(id);
    setMoreOpen(false);
  };

  const isBottomNav = profile.navMode === 'bottom';
  const isTopFull = profile.navMode === 'top-full';
  const touch = profile.touchTarget;

  return (
    <>
      <div className={`sticky top-0 z-40 bg-slate-950/95 backdrop-blur-md shadow-md ${profile.topSafePadding}`}>
        <header
        className={`border-b border-slate-800 px-3 sm:px-6 ${
          profile.isShortViewport ? 'py-1.5' : 'py-2.5 sm:py-3'
        } transition-colors`}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-4">
          <div
            role="button"
            tabIndex={0}
            onClick={() => selectPage('painel')}
            onKeyDown={e => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                selectPage('painel');
              }
            }}
            aria-label="Ir para o Painel do Caçador"
            className="flex items-center gap-2 sm:gap-3 cursor-pointer min-w-0 rounded-xl focus-visible:outline-2 focus-visible:outline-amber-400"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center text-amber-400 shadow-lg shadow-amber-400/10 shrink-0">
              <Terminal className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <span className="font-black text-sm sm:text-lg tracking-wide truncate font-orbitron text-amber-400">
                  SOLO LEGENDS
                </span>
                <span className="hidden xs:inline-block text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border shrink-0 bg-amber-400/10 text-amber-400 border-amber-400/30 font-orbitron">
                  Hunter RPG
                </span>
              </div>
              <span className="hidden sm:block text-[10px] text-slate-400 font-mono truncate">
                Gamified Hunter &amp; Fitness Core
              </span>
            </div>
          </div>

          {isTopFull && (
            <nav
              aria-label="Navegação principal"
              className="hidden lg:flex items-center gap-1 bg-slate-900/90 border border-slate-800 p-1.5 rounded-2xl overflow-x-auto no-scrollbar min-w-0"
            >
              {navItems.map(item => {
                const ativo = paginaAtual === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => selectPage(item.id)}
                    className={`flex items-center gap-1.5 px-2.5 xl:px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer relative shrink-0 ${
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
          )}

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <SincronizacaoStatus
              sincronizando={sincronizando}
              erroSync={erroSync}
              onClickLogin={onOpenLogin}
            />
            <button
              type="button"
              onClick={toggleGuide}
              aria-pressed={guideOpen}
              aria-label={guideOpen ? 'Fechar ajuda desta tela' : 'Mostrar ajuda desta tela'}
              title={guideOpen ? 'Fechar ajuda' : 'Ajuda desta tela'}
              className={`${touch} px-2.5 rounded-xl border transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                guideOpen
                  ? 'bg-amber-400/20 border-amber-400/50 text-amber-300'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white hover:border-slate-700'
              }`}
            >
              <HelpCircle className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline text-[11px] font-orbitron font-bold">Ajuda</span>
            </button>
            <button
              type="button"
              data-testid="global-mute-toggle"
              onClick={audioManager.toggleMute}
              aria-pressed={somMutado}
              className={`${touch} px-2.5 sm:px-3 py-1.5 rounded-xl border transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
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

      {!isBottomNav && (
        <nav
          aria-label="Navegação por seções"
          className="lg:hidden bg-slate-950/95 border-b border-slate-800/80 px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar snap-x"
        >
          {allTopItems.map(item => {
            const ativo = paginaAtual === item.id;
            return (
              <button
                key={item.id}
                onClick={() => selectPage(item.id)}
                className={`snap-start flex items-center gap-1.5 px-3 py-2 ${touch} rounded-xl text-xs font-bold whitespace-nowrap transition-all shrink-0 ${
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
      )}

      </div>

      {isBottomNav && (
        <nav
          aria-label="Navegação inferior"
          className="fixed bottom-0 left-0 right-0 z-40 bg-slate-950/95 backdrop-blur-md border-t border-slate-800 safe-bottom"
        >
          <div className="grid grid-cols-5 items-stretch px-1 pt-1">
            {PRIMARY_ITEMS.slice(0, 2).map(item => {
              const ativo = paginaAtual === item.id;
              const label = item.id === 'treinos' && sessaoAtiva ? 'Treino' : item.shortLabel;
              return (
                <button
                  key={item.id}
                  onClick={() => selectPage(item.id)}
                  className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[54px] rounded-xl text-[10px] font-bold cursor-pointer ${
                    ativo ? 'text-amber-400 bg-amber-400/10' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {item.icon}
                  <span className="truncate max-w-full px-0.5">{label}</span>
                  {'hasBadge' in item && item.hasBadge && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping absolute top-1.5 right-3" />
                  )}
                </button>
              );
            })}
            <button
              onClick={() => selectPage('rotinas')}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[54px] rounded-xl text-[10px] font-bold cursor-pointer ${
                paginaAtual === 'rotinas' ? 'text-amber-400 bg-amber-400/10' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>Rotinas</span>
            </button>
            <button
              onClick={() => selectPage('evolucao')}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[54px] rounded-xl text-[10px] font-bold cursor-pointer ${
                paginaAtual === 'evolucao' ? 'text-amber-400 bg-amber-400/10' : 'text-slate-400 hover:text-white'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              <span>Evolução</span>
            </button>
            <button
              onClick={() => setMoreOpen(true)}
              aria-expanded={moreOpen}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[54px] rounded-xl text-[10px] font-bold cursor-pointer ${
                moreOpen ? 'text-amber-400 bg-amber-400/10' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Menu className="w-4 h-4" />
              <span>Mais</span>
            </button>
          </div>
        </nav>
      )}

      {moreOpen && (
        <div className="fixed inset-0 z-[60] flex items-end bg-slate-950/80 backdrop-blur-sm" onClick={() => setMoreOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Mais telas"
            onClick={e => e.stopPropagation()}
            className="w-full max-h-[78vh] overflow-y-auto bg-slate-950 border-t border-slate-800 rounded-t-3xl p-4 safe-bottom"
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-orbitron text-sm font-black text-amber-400 uppercase tracking-wider">
                Todas as telas
              </h2>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Fechar menu"
                className="touch-target rounded-xl bg-slate-900 border border-slate-800 text-slate-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[...PRIMARY_ITEMS, ...MORE_ITEMS].map(item => {
                const ativo = paginaAtual === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => selectPage(item.id)}
                    className={`${touch} px-3 py-2.5 rounded-xl flex items-center gap-2 text-xs font-bold text-left cursor-pointer ${
                      ativo
                        ? 'bg-amber-400 text-slate-950 font-orbitron'
                        : 'bg-slate-900 text-slate-300 border border-slate-800'
                    }`}
                  >
                    <span className="shrink-0">{item.icon}</span>
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="mt-3 pt-3 border-t border-slate-800 flex justify-center">
              <PWAInstallButton />
            </div>
          </div>
        </div>
      )}
    </>
  );
};
