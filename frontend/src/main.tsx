import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, Bell, ChevronRight, CircleHelp, Download, Dumbbell, Flame, Menu, Play, Plus, ShieldCheck, Sparkles, Target, Timer, Trophy, Upload, Users, X, Zap } from 'lucide-react';
import './styles.css';
import { useGamificationStore } from './gamification/store';
import { getRankForLevel, xpForNextLevel } from './gamification/constants';
import { HunterPanel } from './components/HunterPanel';
import { MissionCard } from './components/MissionCard';
import { parseFicha } from './academy_sync/parser';

const workouts = [
  { name: 'Upper body: força', detail: 'Peito · Costas · Braços', time: '42 min', level: 'NÍVEL 03', color: 'violet', icon: Dumbbell, action: 'workout' as const },
  { name: 'Cardio da masmorra', detail: 'Resistência · HIIT', time: '18 min', level: 'NÍVEL 01', color: 'cyan', icon: Flame, action: 'workout' as const },
  { name: 'Mobilidade do caçador', detail: 'Corpo inteiro · Recuperação', time: '15 min', level: 'NÍVEL 01', color: 'amber', icon: Activity, action: 'set' as const },
];

function downloadText(filename: string, content: string) {
  const blob = new Blob([content], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function App() {
  const [mobileMenu, setMobileMenu] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [active, setActive] = useState('Início');
  const [syncText, setSyncText] = useState('Supino 4x10 60kg\nAgachamento 4x8 80kg\nRemada 3x12 40kg');
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const { stats, missions, achievements, events, completeWorkout, completeSet, recordPersonalRecord, completeSyncMission, checkResets, dismissEvent, exportState, importState } = useGamificationStore();

  useEffect(() => { checkResets(); }, [checkResets]);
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

  const onStartMission = () => { completeWorkout(); setActive('Progresso'); };
  const onStartWorkout = (kind: 'workout' | 'set') => { if (kind === 'set') { completeSet(); completeSet(); completeSet(); } else { completeWorkout(); } };
  const onSync = () => {
    const parsed = parseFicha(syncText, 'text');
    if (parsed.length === 0) { setSyncMsg('Nenhum exercício reconhecido. Use o formato: Nome 3x10 20kg'); return; }
    completeSyncMission();
    setSyncMsg(`${parsed.length} exercício(s) reconhecido(s) e ficha sincronizada.`);
  };
  const onExport = () => downloadText(`ascend-fit-backup-${new Date().toISOString().slice(0,10)}.json`, exportState());
  const onImport = async (file: File | undefined) => {
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const res = importState(data);
      setSyncMsg(res.message);
    } catch {
      setSyncMsg('Arquivo de backup inválido.');
    }
  };

  const nav = ['Início', 'Treinos', 'Progresso', 'Comunidade'];

  return (
    <main>
      <div className="ambient a1" /><div className="ambient a2" />
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Ascend Fit início"><span className="brand-mark"><Zap size={18} fill="currentColor" /></span><span>ASCEND<span>FIT</span></span></a>
        <nav aria-label="Principal">{nav.map(i => <button key={i} className={active === i ? 'active' : ''} onClick={() => setActive(i)}>{i}</button>)}</nav>
        <div className="header-actions">
          <button className="icon-button" onClick={() => setNotificationOpen(v => !v)} aria-label="Notificações" aria-expanded={notificationOpen}><Bell size={19} />{events.length > 0 && <i />}</button>
          <button className="avatar" aria-label="Perfil">{rank.rank}</button>
          <button className="menu-button" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Menu" aria-expanded={mobileMenu}>{mobileMenu ? <X /> : <Menu />}</button>
        </div>
        {notificationOpen && <div className="notification" role="status"><strong>Sistema</strong><br />{events[0]?.message ?? 'Nenhuma notificação nova. Complete um treino para ganhar XP.'}</div>}
      </header>

      {mobileMenu && <div className="mobile-nav">{nav.map(i => <button key={i} onClick={() => { setActive(i); setMobileMenu(false); }}>{i}</button>)}</div>}

      <section className="hero" id="top">
        <div className="hero-copy">
          <p className="eyebrow"><span />SISTEMA ONLINE</p>
          <h1>Seu próximo nível<br />começa <em>agora.</em></h1>
          <p className="intro">Treinos inteligentes, metas reais e uma jornada feita para você evoluir — uma repetição por vez.</p>
          <div className="hero-actions">
            <button className="primary" onClick={onStartMission}>INICIAR MISSÃO <ChevronRight size={17} /></button>
            <button className="text-button" onClick={() => document.querySelector('#treinos')?.scrollIntoView({ behavior: 'smooth' })}>ver treinos <span>↓</span></button>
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
          <button className="link-button" onClick={() => setActive('Progresso')}>ver progresso <ChevronRight size={17} /></button>
        </div>

        <div className="mission-card">
          <div className="mission-glow" />
          <div className="mission-icon"><Dumbbell size={25} /></div>
          <div className="mission-info">
            <p className="mission-label">MISSÃO PRINCIPAL</p>
            <h3>Força total — semana 2</h3>
            <p>Desenvolva sua força com um plano feito para o seu nível.</p>
            <div className="tags"><span><Timer size={14} /> 38 min</span><span><Flame size={14} /> 420 kcal</span><span><Target size={14} /> 6 exercícios</span></div>
          </div>
          <div className="mission-xp">
            <small>RECOMPENSA</small>
            <b>+50 <em>XP</em></b>
            <button onClick={onStartMission}><Play size={17} fill="currentColor" /> concluir treino</button>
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
          <button className="round-button" aria-label="Registrar recorde pessoal" onClick={recordPersonalRecord}><Plus size={19} /></button>
        </div>
        <div className="workouts">
          {workouts.map(({ name, detail, time, level, color, icon: Icon, action }) => (
            <article className={'workout ' + color} key={name}>
              <div className="workout-icon"><Icon size={23} /></div>
              <span>{level}</span>
              <h3>{name}</h3>
              <p>{detail}</p>
              <footer><span><Timer size={14} />{time}</span><button onClick={() => onStartWorkout(action)} aria-label={'Concluir ' + name}><ChevronRight size={18} /></button></footer>
            </article>
          ))}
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
              {daily.map(m => (
                <MissionCard
                  key={m.id}
                  mission={m}
                  onAction={m.id === 'workout_1' ? completeWorkout : m.id === 'sets_5' ? completeSet : m.id === 'sync' ? onSync : undefined}
                  actionLabel={m.id === 'workout_1' ? 'Concluir treino' : m.id === 'sets_5' ? '+1 série' : 'Sincronizar'}
                />
              ))}
            </div>
            <h3 className="subhead">Missões semanais</h3>
            <div className="missions-list">
              {weekly.map(m => (
                <MissionCard key={m.id} mission={m} onAction={m.id === 'pr_1' ? recordPersonalRecord : undefined} actionLabel="Registrar PR" />
              ))}
            </div>
          </div>
        </div>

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
            <h3 className="subhead">Backup local (JSON)</h3>
            <p className="muted">Exporte seu progresso para não perder dados. Você pode importar em outro dispositivo/navegador.</p>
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
        <button className="primary" onClick={onStartMission}>COMEÇAR AGORA <ChevronRight size={17} /></button>
      </section>

      <footer className="footer">
        <a className="brand" href="#top"><span className="brand-mark"><Zap size={15} fill="currentColor" /></span>ASCEND<span>FIT</span></a>
        <p>Treine. Evolua. Domine seu próximo nível.</p>
        <div><button aria-label="Ajuda" onClick={() => setActive('Progresso')}><CircleHelp size={18} /></button><button aria-label="Comunidade" onClick={() => document.querySelector('#comunidade')?.scrollIntoView({behavior:'smooth'})}><Users size={18} /></button></div>
      </footer>

      {events[0] && (
        <div className="toast" role="status" aria-live="polite">
          <Sparkles size={19} />
          <div><b>SISTEMA</b><span>{events[0].message}</span></div>
        </div>
      )}
    </main>
  );

}

createRoot(document.getElementById('root')!).render(<App />);
