import React, { Suspense, useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { JogadorProvider, useJogador } from './context/JogadorContext';
import { ScreenProfileProvider, useScreenProfile } from './context/ScreenProfileContext';
import { Navbar } from './components/Navbar';
import { ScreenHelp } from './components/ScreenHelp';
import { LevelUpModal } from './components/LevelUpModal';
import { RestTimer } from './components/RestTimer';
import { OfflineIndicator } from './components/OfflineIndicator';
import { useWakeLock } from './ascend-core/fitness/wakelock';
import { APP_ATUALIZADO_EVENT, APP_BUILD_ID, APP_VERSAO_EVENT } from './services/appUpdate';

// Code-splitting: cada tela é carregada sob demanda para reduzir o bundle inicial.
const PainelView = React.lazy(() => import('./components/PainelView').then((m) => ({ default: m.PainelView })));
const TreinosView = React.lazy(() => import('./components/TreinosView').then((m) => ({ default: m.TreinosView })));
const WorkoutSessionView = React.lazy(() => import('./components/WorkoutSessionView').then((m) => ({ default: m.WorkoutSessionView })));
const RoutinesView = React.lazy(() => import('./components/RoutinesView').then((m) => ({ default: m.RoutinesView })));
const ExerciseLibraryView = React.lazy(() => import('./components/ExerciseLibraryView').then((m) => ({ default: m.ExerciseLibraryView })));
const Calculadora1RM = React.lazy(() => import('./components/Calculadora1RM').then((m) => ({ default: m.Calculadora1RM })));
const BodyMetricsView = React.lazy(() => import('./components/BodyMetricsView').then((m) => ({ default: m.BodyMetricsView })));
const SincronizarView = React.lazy(() => import('./components/SincronizarView').then((m) => ({ default: m.SincronizarView })));
const SecurityBountiesView = React.lazy(() => import('./components/SecurityBountiesView').then((m) => ({ default: m.SecurityBountiesView })));
const ConquistasView = React.lazy(() => import('./components/ConquistasView').then((m) => ({ default: m.ConquistasView })));
const ConfiguracoesView = React.lazy(() => import('./components/ConfiguracoesView').then((m) => ({ default: m.ConfiguracoesView })));
const ProgressoChartsView = React.lazy(() => import('./components/ProgressoChartsView').then((m) => ({ default: m.ProgressoChartsView })));
const HunterBestiary = React.lazy(() => import('./components/HunterBestiary').then((m) => ({ default: m.HunterBestiary })));
const RankDuelsView = React.lazy(() => import('./components/RankDuelsView').then((m) => ({ default: m.RankDuelsView })));
const SobreProjetoView = React.lazy(() => import('./components/SobreProjetoView').then((m) => ({ default: m.SobreProjetoView })));
const LoginView = React.lazy(() => import('./components/LoginView').then((m) => ({ default: m.LoginView })));

// Fallback da suspensão das telas lazy (code-splitting por rota).
const TelaCarregando: React.FC = () => (
  <div className="flex items-center justify-center min-h-[240px] text-sm text-slate-400">Carregando...</div>
);

// Mantém a tela ligada enquanto há uma sessão de treino ativa
// (mesmo padrão do gymMe: Wake Lock re-adquire ao voltar a ser visível).
const WakeLockSessao: React.FC = () => {
  const { sessaoAtiva } = useJogador();
  useWakeLock(!!sessaoAtiva);
  return null;
};

// Aviso discreto quando uma nova versão é aplicada neste dispositivo.
const AvisoAtualizacao: React.FC = () => {
  const [visivel, setVisivel] = React.useState(false);
  const [texto, setTexto] = React.useState('');

  React.useEffect(() => {
    const mostrar = (msg: string) => {
      setTexto(msg);
      setVisivel(true);
      window.setTimeout(() => setVisivel(false), 6000);
    };
    const onVersao = () => mostrar('App atualizado neste dispositivo. Seus dados foram preservados.');
    const onAtualizado = () => mostrar('Nova versão detectada. Atualizando...');
    window.addEventListener(APP_VERSAO_EVENT, onVersao as EventListener);
    window.addEventListener(APP_ATUALIZADO_EVENT, onAtualizado as EventListener);
    return () => {
      window.removeEventListener(APP_VERSAO_EVENT, onVersao as EventListener);
      window.removeEventListener(APP_ATUALIZADO_EVENT, onAtualizado as EventListener);
    };
  }, []);

  if (!visivel) return null;
  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[80] max-w-[92vw] px-4 py-2 rounded-xl border border-emerald-500/40 bg-slate-950/95 text-emerald-200 text-xs font-semibold shadow-lg backdrop-blur">
      {texto}
      <span className="ml-2 text-slate-500 font-mono">build {APP_BUILD_ID}</span>
    </div>
  );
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
        <Suspense fallback={<TelaCarregando />}>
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
        </Suspense>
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

      {showLoginModal && (
        <Suspense fallback={null}>
          <LoginView onClose={() => setShowLoginModal(false)} />
        </Suspense>
      )}
      <WakeLockSessao />
      <AvisoAtualizacao />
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
