import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, Bell, ChevronRight, CircleHelp, Download, Dumbbell, Flame, Menu, Play, Plus, ShieldCheck, Sparkles, Target, Timer, Trophy, Upload, Users, X, Zap } from 'lucide-react';
import './styles.css';
import { useGamificationStore } from './gamification/store';
import { getRankForLevel, xpForNextLevel } from './gamification/constants';
import { useFitnessStore } from './fitness/store';
import { routineSummary } from './fitness/catalog';
import { activeDoneSetCount } from './fitness/workout';
import { HunterPanel } from './components/HunterPanel';
import { MissionCard } from './components/MissionCard';
import { WorkoutSession } from './components/WorkoutSession';
import { WorkoutHistory } from './components/WorkoutHistory';
import { parseFicha } from './academy_sync/parser';

function downloadText(filename: string, content: string) {
  const blob = new Blob([content], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const navItems = ['Início', 'Treinos', 'Progresso', 'Comunidade'];
const navTargets: Record<string, string> = {
  'Início': 'top',
  'Treinos': 'treinos',
  'Progresso': 'progresso',
  'Comunidade': 'comunidade',
};

const routineVisuals = [
  { color: 'violet', icon: Dumbbell },
  { color: 'cyan', icon: Flame },
  { color: 'amber', icon: Activity },
];

const restOptions = [45, 60, 90, 120, 180, 300];
const restLabel = (seconds: number) => {
  if (seconds < 60) return `${seconds} s`;
  const min = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return rest === 0 ? `${min} min` : `${min} min ${rest} s`;
};

function App() {
  const [mobileMenu, setMobileMenu] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [activeNav, setActiveNav] = useState('Início');
  const [sessionOpen, setSessionOpen] = useState(false);
  const [syncText, setSyncText] = useState('Supino 4x10 60kg\nAgachamento 4x8 80kg\nRemada 3x12 40kg');
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const { stats, missions, achievements, events, completeSyncMission, checkResets, dismissEvent, exportState, importState } = useGamificationStore();
  const {
    routines,
    active: activeWorkout,
    customExercises,
    settings,
    startRoutine,
    startFreestyle,
    updateSettings,
    exportFitness,
    importFitness,
  } = useFitnessStore();

  useEffect(() => {
    checkResets();
    const id = window.setInterval(checkResets, 60_000);
    return () => window.clearInterval(id);
  }, [checkResets]);

  useEffect(() => {
    // Retoma automaticamente um treino ativo que sobreviveu ao recarregamento da página.
    if (useFitnessStore.getState().active) setSessionOpen(true);
  }, []);

  useEffect(() => {
    if (events.length === 0) return;
    const t = setTimeout(() => dismissEvent(events[0].id), 3200);
    return () => clearTimeout(t);
  }, [events, dismissEvent]);

  const rank = getRankForLevel(stats.level);
  const next = xpForNextLevel(stats.level);
  const xpPercent = Math.min((stats.xp / next) * 100, 100);
  const daily = missions.filter(m => m.type === 'daily');
  const weekly = missions.filter(m => m.type === 'weekly');

  const primaryRoutine = routines[0];
  const primarySummary = primaryRoutine ? routineSummary(primaryRoutine, customExercises) : null;
  const activeDone = activeDoneSetCount(activeWorkout);

  const goTo = (label: string, closeMenu = false) => {
    setActiveNav(label);
    if (closeMenu) setMobileMenu(false);
    const target = navTargets[label];
    if (target) document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const startOrResumeRoutine = (routineId?: string) => {
    if (activeWorkout) {
      setSessionOpen(true);
      return;
    }
    const targetId = routineId ?? primaryRoutine?.id;
    if (targetId && startRoutine(targetId)) setSessionOpen(true);
  };

  const startFreestyleSession = () => {
    if (activeWorkout) {
      setSessionOpen(true);
      return;
    }
    startFreestyle();
    setSessionOpen(true);
  };

  const onStartMission = () => startOrResumeRoutine(primaryRoutine?.id);

  const missionAction = (missionId: string): { onAction?: () => void; actionLabel?: string } => {
    if (missionId === 'sync') return { onAction: onSync, actionLabel: 'Sincronizar' };
    if (missionId === 'workout_1') return { onAction: onStartMission, actionLabel: 'Iniciar treino' };
    if (missionId === 'sets_5' || missionId === 'pr_1' || missionId === 'week_5') {
      return { onAction: onStartMission, actionLabel: 'Treinar' };
    }
    return {};
  };

  const onSync = () => {
    const parsed = parseFicha(syncText, 'text');
    if (parsed.length === 0) { setSyncMsg('Nenhum exercício reconhecido. Use o formato: Nome 3x10 20kg'); return; }
    completeSyncMission();
    setSyncMsg(`${parsed.length} exercício(s) reconhecido(s) e ficha sincronizada.`);
  };

  const onExport = () => {
    const backup = {
      version: 3,
      kind: 'ascend-fit-backup',
      exportedAt: new Date().toISOString(),
      gamification: JSON.parse(exportState()),
      fitness: exportFitness(),
    };
    downloadText(`ascend-fit-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(backup, null, 2));
  };

  const onImport = async (file: File | undefined) => {
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (data && typeof data === 'object' && 'gamification' in data) {
        const gameResult = importState(data.gamification);
        if (!gameResult.ok) {
          setSyncMsg(gameResult.message);
          return;
        }
        const fitnessResult = 'fitness' in data ? importFitness(data.fitness) : { ok: true, message: '' };
        setSyncMsg(
          fitnessResult.ok
            ? 'Backup completo importado: progresso e treinos restaurados.'
            : `Progresso restaurado, mas os treinos falharam: ${fitnessResult.message}`,
        );
      } else {
        const result = importState(data);
        setSyncMsg(
          result.ok
            ? 'Backup antigo importado: apenas o progresso de gamificação foi restaurado.'
            : result.message,
        );
      }
    } catch {
      setSyncMsg('Arquivo de backup inválido.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <main>
      <div className="ambient a1" /><div className="ambient a2" />
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Ascend Fit início"><span className="brand-mark"><Zap size={18} fill="currentColor" /></span><span>ASCEND<span>FIT</span></span></a>
        <nav aria-label="Principal">{navItems.map(item => <button key={item} className={activeNav === item ? 'active' : ''} onClick={() => goTo(item)}>{item}</button>)}</nav>
        <div className="header-actions">
          <button className="icon-button" onClick={() => setNotificationOpen(v => !v)} aria-label="Notificações" aria-expanded={notificationOpen}><Bell size={19} />{events.length > 0 && <i />}</button>
          <button className="avatar" aria-label="Perfil">{rank.rank}</button>
          <button className="menu-button" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Menu" aria-expanded={mobileMenu}>{mobileMenu ? <X /> : <Menu />}</button>
        </div>
        {notificationOpen && <div className="notification" role="status"><strong>Sistema</strong><br />{events[0]?.message ?? 'Nenhuma notificação nova. Conclua séries e treinos para ganhar XP.'}</div>}
      </header>

      {mobileMenu && <div className="mobile-nav">{navItems.map(item => <button key={item} onClick={() => goTo(item, true)}>{item}</button>)}</div>}

      <section className="hero" id="top">
        <div className="hero-copy">
          <p className="eyebrow"><span />SISTEMA ONLINE</p>
          <h1>Seu próximo nível<br />começa <em>agora.</em></h1>
          <p className="intro">Treinos inteligentes, metas reais e uma jornada feita para você evoluir — uma repetição por vez.</p>
          <p className="free-badge">100% gratuito · Sem anúncios · Dados no seu aparelho</p>
          <div className="hero-actions">
            <button className="primary" onClick={onStartMission}>{activeWorkout ? 'CONTINUAR TREINO' : 'INICIAR MISSÃO'} <ChevronRight size={17} /></button>
            <button className="text-button" onClick={() => goTo('Treinos')}>ver treinos <span>↓</span></button>
          </div>
        </div>
        <div className="hero-visual" aria-label="Painel de evolução">
          <div className="arc arc1" /><div className="arc arc2" />
          <div className="hero-orb"><span>LVL</span><b>{stats.level}</b><small>{rank.title.toUpperCase()}</small></div>
          <div className="floating-card fc1"><Sparkles size={15} /><span>+50 XP</span><small>por treino</small></div>
          <div className="floating-card fc2"><Trophy size={15} /><span>RANK {rank.rank}</span><small>em evolução</small></div>
          <div className="silhouette"><span className="head" /><span className="body" /><span className="arm left" /><span className="arm right" /><span className="leg left" /><span className="leg right" /></div>
        </div>
      </section>

      <section className="stats">
        <div><b>{stats.level}</b><span>Nível atual</span></div>
        <div><b>{stats.totalXP.toLocaleString('pt-BR')}</b><span>XP acumulado</span></div>
        <div><b>{String(stats.streak).padStart(2, '0')}</b><span>Dias de sequência</span></div>
        <div><b>RANK {rank.rank}</b><span>{rank.title}</span></div>
      </section>

      <section className="content" id="treinos">
        <div className="section-heading">
          <div><p className="eyebrow"><span />MISSÃO DO DIA</p><h2>O sistema preparou<br />isso para você.</h2></div>
          <button className="link-button" onClick={() => goTo('Progresso')}>ver progresso <ChevronRight size={17} /></button>
        </div>

        {activeWorkout && (
          <div className="active-banner" role="status">
            <div>
              <span className="active-label"><i className="pulse-dot" /> TREINO EM ANDAMENTO</span>
              <strong>{activeWorkout.name}</strong>
              <small>{activeDone} série{activeDone === 1 ? '' : 's'} concluída{activeDone === 1 ? '' : 's'} · retome de onde parou</small>
            </div>
            <button className="primary" onClick={() => setSessionOpen(true)}><Play size={16} fill="currentColor" /> Continuar treino</button>
          </div>
        )}

        <div className="mission-card">
          <div className="mission-glow" />
          <div className="mission-icon"><Dumbbell size={25} /></div>
          <div className="mission-info">
            <p className="mission-label">MISSÃO PRINCIPAL</p>
            <h3>{primaryRoutine?.name ?? 'Treino livre'}</h3>
            <p>{primaryRoutine?.description ?? 'Monte seu treino escolhendo os exercícios da biblioteca.'}</p>
            <div className="tags">
              <span><Timer size={14} /> {primarySummary?.minutes ?? 0} min</span>
              <span><Target size={14} /> {primarySummary?.exerciseCount ?? 0} exercícios</span>
              <span><Sparkles size={14} /> {primarySummary?.totalSets ?? 0} séries</span>
            </div>
          </div>
          <div className="mission-xp">
            <small>RECOMPENSA</small>
            <b>+50 <em>XP</em></b>
            <button onClick={onStartMission}><Play size={17} fill="currentColor" /> {activeWorkout ? 'continuar treino' : 'iniciar treino'}</button>
          </div>
        </div>

        <div className="progress-grid">
          <article className="level-card">
            <div className="card-top"><span>NÍVEL DO CAÇADOR</span><ShieldCheck size={20} /></div>
            <div className="level-row"><b>{stats.level}</b><div><strong>{rank.title} — você está evoluindo.</strong><p>Faltam {Math.max(next - stats.xp, 0)} XP para o nível {stats.level + 1}</p><div className="progress"><i style={{ width: `${xpPercent}%` }} /></div></div></div>
          </article>
          <article className="streak-card">
            <div><p>SEQUÊNCIA ATUAL</p><b>{String(stats.streak).padStart(2, '0')} <small>dias</small></b><span>Seu melhor: {stats.bestStreak} dias</span></div>
            <div className="flame"><Flame size={40} fill="currentColor" /></div>
          </article>
        </div>

        <div className="section-heading compact">
          <div><p className="eyebrow"><span />ESCOLHA SUA JORNADA</p><h2>Treinos disponíveis.</h2></div>
          <button className="round-button" aria-label="Iniciar treino livre" title="Iniciar treino livre" onClick={startFreestyleSession}><Plus size={19} /></button>
        </div>
        <div className="workouts">
          {routines.map((routine, index) => {
            const visual = routineVisuals[index % routineVisuals.length];
            const Icon = visual.icon;
            const summary = routineSummary(routine, customExercises);
            return (
              <article className={'workout ' + visual.color} key={routine.id}>
                <div className="workout-icon"><Icon size={23} /></div>
                <span>{summary.exerciseCount} EXERCÍCIOS · {summary.totalSets} SÉRIES</span>
                <h3>{routine.name}</h3>
                <p>{summary.groups}</p>
                <footer>
                  <span><Timer size={14} />{summary.minutes} min</span>
                  <button onClick={() => startOrResumeRoutine(routine.id)} aria-label={'Iniciar ' + routine.name} title={`Iniciar ${routine.name}`}><ChevronRight size={18} /></button>
                </footer>
              </article>
            );
          })}
        </div>

        <div className="workout-settings" aria-label="Preferências de treino">
          <label>
            Descanso padrão
            <select value={settings.restSec} onChange={e => updateSettings({ restSec: Number(e.target.value) })}>
              {restOptions.map(seconds => <option key={seconds} value={seconds}>{restLabel(seconds)}</option>)}
              {!restOptions.includes(settings.restSec) && <option value={settings.restSec}>{restLabel(settings.restSec)}</option>}
            </select>
          </label>
          <label className="toggle">
            <input type="checkbox" checked={settings.keepAwake} onChange={e => updateSettings({ keepAwake: e.target.checked })} />
            Manter tela ligada durante o treino
          </label>
          <label className="toggle">
            <input type="checkbox" checked={settings.sound} onChange={e => updateSettings({ sound: e.target.checked })} />
            Som e vibração no fim do descanso
          </label>
        </div>
      </section>

      <section className="content panel-section" id="progresso">
        <div className="section-heading">
          <div><p className="eyebrow"><span />PROGRESSO REAL</p><h2>Seu painel de caçador.</h2></div>
        </div>
        <div className="panel-grid">
          <HunterPanel />
          <div className="missions-column">
            <h3 className="subhead">Missões diárias</h3>
            <div className="missions-list">
              {daily.map(m => <MissionCard key={m.id} mission={m} {...missionAction(m.id)} />)}
            </div>
            <h3 className="subhead">Missões semanais</h3>
            <div className="missions-list">
              {weekly.map(m => <MissionCard key={m.id} mission={m} {...missionAction(m.id)} />)}
            </div>
          </div>
        </div>

        <WorkoutHistory />

        <div className="achievements-block">
          <h3 className="subhead">Conquistas</h3>
          <div className="achievements-grid">
            {achievements.map(a => (
              <div key={a.id} className={`achievement ${a.unlocked ? 'unlocked' : ''}`} title={a.description}>
                <span className="ach-icon">{a.icon}</span>
                <div><strong>{a.title}</strong><p>{a.description}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="content panel-section" id="sync">
        <div className="section-heading">
          <div><p className="eyebrow"><span />FICHA DA ACADEMIA</p><h2>Sincronize e faça backup.</h2></div>
        </div>
        <div className="sync-grid">
          <div className="sync-card">
            <h3 className="subhead">Importar ficha (texto)</h3>
            <p className="muted">Formato: <code>Nome 3x10 20kg</code> (uma linha por exercício).</p>
            <textarea className="sync-input" value={syncText} onChange={e => setSyncText(e.target.value)} rows={6} aria-label="Ficha da academia" />
            <div className="sync-actions">
              <button className="primary" onClick={onSync}>Sincronizar ficha</button>
            </div>
            {syncMsg && <p className="sync-msg" role="status">{syncMsg}</p>}
          </div>
          <div className="sync-card">
            <h3 className="subhead">Backup completo (JSON)</h3>
            <p className="muted">Exporte progresso, missões, conquistas, histórico de treinos, rotinas e exercícios personalizados. Você pode importar em outro dispositivo/navegador — backups antigos continuam compatíveis.</p>
            <div className="sync-actions">
              <button className="secondary" onClick={onExport}><Download size={16} /> Exportar backup</button>
              <button className="secondary" onClick={() => fileRef.current?.click()}><Upload size={16} /> Importar backup</button>
              <input ref={fileRef} type="file" accept="application/json" hidden onChange={e => onImport(e.target.files?.[0])} />
            </div>
            <p className="muted small">Os dados ficam salvos localmente neste dispositivo (localStorage). Backup recomendado antes de limpar dados do navegador.</p>
          </div>
        </div>
      </section>

      <section className="cta" id="comunidade">
        <div><p className="eyebrow"><span />SEM LIMITES</p><h2>O seu corpo é<br />o seu <em>portal.</em></h2></div>
        <button className="primary" onClick={onStartMission}>{activeWorkout ? 'CONTINUAR TREINO' : 'COMEÇAR AGORA'} <ChevronRight size={17} /></button>
      </section>

      <footer className="footer">
        <a className="brand" href="#top"><span className="brand-mark"><Zap size={15} fill="currentColor" /></span>ASCEND<span>FIT</span></a>
        <p>Treine. Evolua. Domine seu próximo nível. <span className="free-note">Grátis para sempre, sem assinaturas ou anúncios.</span></p>
        <div>
          <button aria-label="Ajuda" onClick={() => goTo('Progresso')}><CircleHelp size={18} /></button>
          <button aria-label="Comunidade" onClick={() => goTo('Comunidade')}><Users size={18} /></button>
        </div>
      </footer>

      {events[0] && (
        <div className="toast" role="status" aria-live="polite">
          <Sparkles size={19} />
          <div><b>SISTEMA</b><span>{events[0].message}</span></div>
        </div>
      )}

      {sessionOpen && activeWorkout && <WorkoutSession onClose={() => setSessionOpen(false)} />}
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
