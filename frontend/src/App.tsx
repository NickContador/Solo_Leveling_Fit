import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { JogadorProvider, useJogador } from './context/JogadorContext';
import { ScreenProfileProvider, useScreenProfile } from './context/ScreenProfileContext';
import { Navbar } from './components/Navbar';
import { ScreenHelp } from './components/ScreenHelp';
import { PainelView } from './components/PainelView';
import { TreinosView } from './components/TreinosView';
import { WorkoutSessionView } from './components/WorkoutSessionView';
import { RoutinesView } from './components/RoutinesView';
import { ExerciseLibraryView } from './components/ExerciseLibraryView';
import { Calculadora1RM } from './components/Calculadora1RM';
import { BodyMetricsView } from './components/BodyMetricsView';
import { SincronizarView } from './components/SincronizarView';
import { SecurityBountiesView } from './components/SecurityBountiesView';
import { ConquistasView } from './components/ConquistasView';
import { ConfiguracoesView } from './components/ConfiguracoesView';
import { ProgressoChartsView } from './components/ProgressoChartsView';
import { LevelUpModal } from './components/LevelUpModal';
import { RestTimer } from './components/RestTimer';
import { OfflineIndicator } from './components/OfflineIndicator';
import { HunterBestiary } from './components/HunterBestiary';
import { RankDuelsView } from './components/RankDuelsView';
import { SobreProjetoView } from './components/SobreProjetoView';
import { LoginView } from './components/LoginView';
import { useWakeLock } from './ascend-core/fitness/wakelock';

// Mantém a tela ligada enquanto há uma sessão de treino ativa
// (mesmo padrão do gymMe: Wake Lock re-adquire ao voltar a ser visível).
const WakeLockSessao: React.FC = () => {
  const { sessaoAtiva } = useJogador();
  useWakeLock(!!sessaoAtiva);
  return null;
};

const HomePage: React.FC<{ onOpenLogin: () => void }> = ({ onOpenLogin }) => {
  return <PainelView onOpenLogin={onOpenLogin} />;
};

const TreinosPage: React.FC = () => {
  const { sessaoAtiva, iniciarSessaoTreino } = useJogador();
  const [aba, setAba] = React.useState<'tracker' | 'ficha'>(sessaoAtiva ? 'tracker' : 'ficha');

  React.useEffect(() => {
    if (sessaoAtiva) {
      setAba('tracker');
    }
  }, [sessaoAtiva]);

  if (sessaoAtiva || aba === 'tracker') {
    return <WorkoutSessionView onFechar={() => setAba('ficha')} />;
  }

  return (
    <div className="space-y-4">
      <div className="bg-gradient-to-r from-slate-900 to-slate-950 border border-emerald-500/30 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
        <div>
          <span className="text-xs uppercase font-bold text-amber-400 tracking-wider block font-orbitron">
            ⚔️ Solo Legends Live Workout Logger
          </span>
          <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
            Registre suas séries, cargas e descansos em tempo real para ganhar XP, atributos e Shadow Quests.
          </p>
        </div>
        <button
          onClick={() => {
            iniciarSessaoTreino(undefined, 'Treino Livre do Dia');
            setAba('tracker');
          }}
          className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs sm:text-sm rounded-xl shadow-md shadow-emerald-500/20 transition-transform active:scale-95 shrink-0 cursor-pointer"
        >
          Iniciar Treino Agora
        </button>
      </div>

      <TreinosView />
    </div>
  );
};

const MainLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);
  const { profile } = useScreenProfile();
  const [showLoginModal, setShowLoginModal] = useState(false);

  const getTabFromPath = () => {
    if (location.pathname === '/evolucao' || location.pathname === '/graficos') return 'evolucao';
    if (location.pathname === '/rotinas') return 'rotinas';
    if (location.pathname === '/exercicios') return 'exercicios';
    if (location.pathname === '/calculadora-1rm') return '1rm';
    if (location.pathname === '/medidas') return 'medidas';
    if (location.pathname === '/sincronizar') return 'sincronizar';
    if (location.pathname === '/seguranca') return 'seguranca';
    if (location.pathname === '/bestiario') return 'bestiario';
    if (location.pathname === '/duelos') return 'duelos';
    if (location.pathname === '/conquistas') return 'conquistas';
    if (location.pathname === '/ajustes') return 'ajustes';
    if (location.pathname === '/sobre') return 'sobre';
    if (location.pathname === '/treinos') return 'treinos';
    return 'painel';
  };

  const setPaginaAtual = (tab: string) => {
    if (tab === 'painel') navigate('/');
    if (tab === 'evolucao') navigate('/evolucao');
    if (tab === 'rotinas') navigate('/rotinas');
    if (tab === 'exercicios') navigate('/exercicios');
    if (tab === '1rm') navigate('/calculadora-1rm');
    if (tab === 'medidas') navigate('/medidas');
    if (tab === 'treinos') navigate('/treinos');
    if (tab === 'sincronizar') navigate('/sincronizar');
    if (tab === 'seguranca') navigate('/seguranca');
    if (tab === 'bestiario') navigate('/bestiario');
    if (tab === 'duelos') navigate('/duelos');
    if (tab === 'conquistas') navigate('/conquistas');
    if (tab === 'ajustes') navigate('/ajustes');
    if (tab === 'sobre') navigate('/sobre');
  };

  const tabAtual = getTabFromPath();

  return (
    <div
      data-screen-format={profile.format}
      data-screen-orientation={profile.orientation}
      data-layout-density={profile.density}
      data-nav-mode={profile.navMode}
      className="min-h-screen bg-[#090d16] text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-slate-950 overflow-x-clip"
    >
      <Navbar
        paginaAtual={tabAtual}
        setPaginaAtual={setPaginaAtual}
        onOpenLogin={() => setShowLoginModal(true)}
      />
      <main
        className={`flex-1 max-w-7xl w-full mx-auto ${
          profile.density === 'compact' ? 'px-3 py-3' : 'px-3 sm:px-6 lg:px-8 py-4 sm:py-6'
        } ${profile.bottomSafePadding}`}
      >
        <ScreenHelp tab={tabAtual} />
        <Routes>
          <Route path="/" element={<HomePage onOpenLogin={() => setShowLoginModal(true)} />} />
          <Route path="/evolucao" element={<ProgressoChartsView />} />
          <Route path="/graficos" element={<ProgressoChartsView />} />
          <Route path="/treinos" element={<TreinosPage />} />
          <Route path="/rotinas" element={<RoutinesView />} />
          <Route path="/exercicios" element={<ExerciseLibraryView />} />
          <Route path="/calculadora-1rm" element={<Calculadora1RM />} />
          <Route path="/medidas" element={<BodyMetricsView />} />
          <Route path="/sincronizar" element={<SincronizarView />} />
          <Route path="/seguranca" element={<SecurityBountiesView />} />
          <Route path="/bestiario" element={<HunterBestiary />} />
          <Route path="/duelos" element={<RankDuelsView />} />
          <Route path="/conquistas" element={<ConquistasView />} />
          <Route path="/ajustes" element={<ConfiguracoesView />} />
          <Route path="/sobre" element={<SobreProjetoView />} />
        </Routes>
      </main>

      <footer
        className={`border-t border-slate-800/80 bg-slate-950/60 px-4 py-4 ${
          profile.navMode === 'bottom' ? 'pb-[calc(6.5rem+env(safe-area-inset-bottom))]' : ''
        }`}
      >
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <span>Solo Legends &middot; 100% Gratuito &amp; Offline-First</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => navigate('/sobre')}
              className="min-h-[44px] px-1 text-slate-300 hover:text-amber-400 transition-colors cursor-pointer"
            >
              Visão Geral, Roteiro &amp; Apoio Comunitário
            </button>
            <button
              type="button"
              onClick={() => navigate('/ajustes')}
              className="min-h-[44px] px-1 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              Backup JSON
            </button>
            <button
              type="button"
              onClick={() => setShowLoginModal(true)}
              className="min-h-[44px] px-1 text-purple-400 hover:text-purple-300 transition-colors cursor-pointer font-bold"
            >
              Sincronizar Cloud
            </button>
          </div>
        </div>
      </footer>

      {showLoginModal && <LoginView onClose={() => setShowLoginModal(false)} />}
      <WakeLockSessao />
      <RestTimer />
      <LevelUpModal />
      <OfflineIndicator />
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <JogadorProvider>
        <ScreenProfileProvider>
          <BrowserRouter basename={import.meta.env.BASE_URL}>
            <MainLayout />
          </BrowserRouter>
        </ScreenProfileProvider>
      </JogadorProvider>
    </AuthProvider>
  );
}
