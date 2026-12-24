import React, { useEffect, useState } from 'react';
import {
  Ghost,
  Sparkles,
  Dumbbell,
  Clock,
  Zap,
  Shield,
  Play,
  Pause,
  CheckCircle2,
  X,
  Plus,
  Terminal,
  KeyRound,
} from 'lucide-react';
import { useJogador } from '../context/JogadorContext';
import { ShadowQuest, ShadowSoldier } from '../types';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import { ShadowExtraction } from './ShadowExtraction';
import {
  calcularBonusPassivoSoldiersPct,
  calcularChanceExtracaoSessao,
  criarCyberLogChallengeDeQuest,
} from '../utils/shadowExtractionLogic';

const RANK_COLORS: Record<string, string> = {
  E: '#94a3b8',
  D: '#38bdf8',
  C: '#a855f7',
  B: '#ec4899',
  A: '#f97316',
  S: '#f59e0b',
};

export const ShadowQuestsPanel: React.FC = () => {
  const layout = useResponsiveLayout();
  const {
    shadowQuestsPendentes,
    shadowSoldiers,
    extractionPoints,
    bonusPassivoShadowPct,
    ultimoRollShadowExtraction,
    sessoesHistorico,
    sessoesRoladasShadowIds,
    tentarExtracaoSombra,
    descartarShadowQuest,
    executarRollShadowSession,
  } = useJogador();

  const sessoesDisponiveisParaRoll = (sessoesHistorico || []).filter(
    s => s.finalizado && s.volumeTotalKg > 0 && !(sessoesRoladasShadowIds || []).includes(s.id)
  );

  const [soldierRecemExtraido, setSoldierRecemExtraido] = useState<ShadowSoldier | null>(null);
  const [erroQuest, setErroQuest] = useState<Record<string, string>>({});
  const [activeCyberMiniGameQuest, setActiveCyberMiniGameQuest] = useState<ShadowQuest | null>(null);

  // Per-quest challenge mode ('finisher' for volume/tempo vs 'cyberlog')
  const [modoQuest, setModoQuest] = useState<Record<string, 'finisher' | 'cyberlog'>>({});

  // Quick volume finisher state per quest
  const [cargaInput, setCargaInput] = useState<Record<string, number>>({});
  const [repsInput, setRepsInput] = useState<Record<string, number>>({});
  const [volumeAcumuladoQuest, setVolumeAcumuladoQuest] = useState<Record<string, number>>({});

  // Quick time finisher state per quest
  const [segundosLogados, setSegundosLogados] = useState<Record<string, number>>({});
  const [timerRodandoId, setTimerRodandoId] = useState<string | null>(null);

  // Cyber-Log decryption state per quest
  const [cyberLogInputs, setCyberLogInputs] = useState<Record<string, string>>({});
  const [mostrarDicaCyberLog, setMostrarDicaCyberLog] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!timerRodandoId) return;
    const interval = window.setInterval(() => {
      setSegundosLogados(prev => ({
        ...prev,
        [timerRodandoId]: (prev[timerRodandoId] || 0) + 1,
      }));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerRodandoId]);

  const handleAdicionarSerieRapida = (quest: ShadowQuest) => {
    const carga = Math.max(0, cargaInput[quest.id] ?? 20);
    const reps = Math.max(0, repsInput[quest.id] ?? 12);
    const volSerie = Math.round(carga * reps);
    if (volSerie <= 0) return;

    setVolumeAcumuladoQuest(prev => ({
      ...prev,
      [quest.id]: (prev[quest.id] || 0) + volSerie,
    }));
    setErroQuest(prev => ({ ...prev, [quest.id]: '' }));
  };

  const getModoAtivo = (quest: ShadowQuest): 'finisher' | 'cyberlog' => {
    if (quest.tipoDesafio === 'cyberlog') return 'cyberlog';
    return modoQuest[quest.id] || 'finisher';
  };

  const handleExtrair = (quest: ShadowQuest) => {
    const modoAtivo = getModoAtivo(quest);
    const log =
      modoAtivo === 'cyberlog'
        ? { cyberLogResposta: cyberLogInputs[quest.id] || '' }
        : quest.tipoDesafio === 'volume'
        ? { volumeLogadoKg: volumeAcumuladoQuest[quest.id] || 0 }
        : { segundosLogados: segundosLogados[quest.id] || 0 };

    const res = tentarExtracaoSombra(quest.id, log);
    if (!res.sucesso) {
      setErroQuest(prev => ({
        ...prev,
        [quest.id]: res.motivo || 'Falha na extração.',
      }));
      return;
    }

    if (timerRodandoId === quest.id) {
      setTimerRodandoId(null);
    }
    setErroQuest(prev => ({ ...prev, [quest.id]: '' }));
    setSoldierRecemExtraido(res.soldier || null);
  };

  return (
    <div className={`bg-slate-900 border border-purple-500/35 rounded-2xl ${layout.spacing.cardPadding} shadow-2xl ${layout.isCompact ? 'space-y-4' : 'space-y-5 sm:space-y-6'} relative overflow-hidden`}>
      <div className="absolute -top-24 -right-24 w-72 h-72 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Section Header & Passive Army Bonus */}
      <div className={`relative z-10 flex flex-col lg:flex-row lg:items-center justify-between ${layout.spacing.sectionGap} border-b border-slate-800 pb-4`}>
        <div className="min-w-0">
          <div className={`flex items-center gap-2 text-purple-400 ${layout.typography.microLabel} font-orbitron tracking-widest uppercase mb-1`}>
            <Ghost className="w-4 h-4 shrink-0" /> SHADOW QUESTS &bull; EXTRAÇÃO DAS SOMBRAS
          </div>
          <h3 className={`${layout.typography.sectionTitle} font-orbitron font-black text-white`}>
            EXÉRCITO DE SOMBRAS &amp; EXTRAÇÕES
          </h3>
          <p className={`text-slate-400 ${layout.typography.bodyText} mt-1`}>
            Cada treino finalizado gera uma chance de Shadow Extraction. Complete o desafio rápido ou decodifique o Cyber-Log para converter a sessão em um Shadow Soldier permanente.
          </p>
        </div>

        <div className="bg-purple-500/10 border border-purple-400/40 px-3.5 sm:px-4 py-3 rounded-xl flex items-center gap-3 w-full lg:w-auto shrink-0">
          <Zap className="w-5 h-5 sm:w-6 sm:h-6 text-purple-400 shrink-0" />
          <div className="min-w-0">
            <span className="text-[10px] text-slate-400 uppercase font-orbitron block">
              Bônus Passivo de XP
            </span>
            <span className="text-lg sm:text-xl font-black font-orbitron text-purple-300 tabular-nums">
              +{bonusPassivoShadowPct}% XP
            </span>
            <span className="text-[11px] font-mono text-slate-400 block truncate">
              {shadowSoldiers.length} {shadowSoldiers.length === 1 ? 'Soldado ativo' : 'Soldados ativos'} · {extractionPoints} Extraction Points
            </span>
          </div>
        </div>
      </div>

      {/* Extraction Celebration Banner */}
      {soldierRecemExtraido && (
        <div className="bg-gradient-to-r from-purple-900/50 via-indigo-900/40 to-purple-900/50 border-2 border-purple-400 rounded-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
          <div className="flex items-start sm:items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-500/20 border border-purple-400/50 text-purple-300 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-orbitron font-bold uppercase tracking-wider text-purple-300 block">
                ARISE! SHADOW EXTRACTION BEM-SUCEDIDA
              </span>
              <p className="text-xs sm:text-sm font-bold text-white mt-0.5">
                {soldierRecemExtraido.nome} (Rank {soldierRecemExtraido.rank}) juntou-se ao seu exército concedendo +{soldierRecemExtraido.bonusXpPassivoPct}% XP passivo permanente!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSoldierRecemExtraido(null)}
            className="w-full sm:w-auto min-h-[40px] sm:min-h-0 text-xs font-orbitron text-purple-200 hover:text-white px-3.5 py-2 sm:py-1.5 rounded-lg bg-purple-500/20 border border-purple-400/30 cursor-pointer shrink-0"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Probability-based Trigger Feedback & Historical Session Scanner */}
      {ultimoRollShadowExtraction && (
        <div
          className={`rounded-xl border p-3 sm:p-3.5 text-xs font-mono flex flex-col sm:flex-row sm:items-center justify-between gap-2 relative z-10 ${
            ultimoRollShadowExtraction.triggered
              ? 'bg-purple-500/10 border-purple-400/40 text-purple-200'
              : 'bg-slate-950/75 border-slate-800 text-slate-400'
          }`}
        >
          <div>
            <span className="font-orbitron font-bold uppercase text-[10px] tracking-wider block text-purple-300">
              Rolagem de Extração Pós-Treino ({ultimoRollShadowExtraction.sessaoNome})
            </span>
            <span>
              Probabilidade: <strong>{ultimoRollShadowExtraction.chancePct}%</strong> &bull; Rolagem:{' '}
              <strong>{ultimoRollShadowExtraction.rollValue.toFixed(1)}%</strong> &mdash;{' '}
              {ultimoRollShadowExtraction.triggered
                ? 'Shadow Extraction ativada com sucesso!'
                : 'A sombra se dissipou neste treino. Conclua outra sessão para nova chance.'}
            </span>
          </div>
          <span
            className={`px-2 py-0.5 rounded text-[10px] font-orbitron font-bold border self-start sm:self-center shrink-0 ${
              ultimoRollShadowExtraction.triggered
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-slate-900 border-slate-700 text-slate-400'
            }`}
          >
            {ultimoRollShadowExtraction.triggered ? 'PORTAL ABERTO' : 'SEM EXTRAÇÃO'}
          </span>
        </div>
      )}

      {sessoesDisponiveisParaRoll.length > 0 && (
        <div className="rounded-xl border border-cyan-500/35 bg-cyan-500/10 p-3 sm:p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
          <div className="text-xs">
            <span className="font-orbitron font-bold text-cyan-300 block">
              Treino Concluído Elegível para Shadow Extraction ({sessoesDisponiveisParaRoll[0].nome})
            </span>
            <span className="text-slate-300 font-mono">
              Probabilidade calculada:{' '}
              <strong>{calcularChanceExtracaoSessao(sessoesDisponiveisParaRoll[0])}%</strong> (volume + séries + PRs)
            </span>
          </div>
          <button
            type="button"
            onClick={() => executarRollShadowSession(sessoesDisponiveisParaRoll[0].id)}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-orbitron font-black text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" /> Rolar Extração
          </button>
        </div>
      )}

      {/* Pending Shadow Extraction Quests */}
      <div className="space-y-3 relative z-10">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h4 className="text-xs font-orbitron text-slate-300 uppercase tracking-wider font-bold">
            Shadow Quests Pendentes ({shadowQuestsPendentes.length})
          </h4>
          {shadowQuestsPendentes.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveCyberMiniGameQuest(shadowQuestsPendentes[0])}
              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-300 font-orbitron font-bold text-[11px] flex items-center gap-1.5 cursor-pointer"
            >
              <Terminal className="w-3.5 h-3.5" /> Abrir Mini-Game Cyber-Log
            </button>
          )}
        </div>

        {shadowQuestsPendentes.length === 0 ? (
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 sm:p-5 text-center text-xs sm:text-sm text-slate-400">
            Finalize um treino no Logger Live para acionar a rolagem probabilística de Shadow Extraction (57% a 98% conforme volume, séries e PRs).
          </div>
        ) : (
          <div className={`grid grid-cols-1 md:grid-cols-2 ${layout.spacing.gridGap}`}>
            {shadowQuestsPendentes.map(quest => {
              const rColor = RANK_COLORS[quest.soldierRank] || '#a855f7';
              const volAtual = volumeAcumuladoQuest[quest.id] || 0;
              const segAtual = segundosLogados[quest.id] || 0;
              const metaVol = quest.metaVolumeKg || 200;
              const metaSeg = quest.metaSegundos || 30;
              const modoAtivo = getModoAtivo(quest);
              const cyberResposta = cyberLogInputs[quest.id] || '';
              const dicaVisivel = !!mostrarDicaCyberLog[quest.id];
              const pct =
                modoAtivo === 'cyberlog'
                  ? cyberResposta.trim().length > 0
                    ? 60
                    : 8
                  : quest.tipoDesafio === 'volume'
                  ? Math.min(100, (volAtual / metaVol) * 100)
                  : Math.min(100, (segAtual / metaSeg) * 100);
              const pronto =
                modoAtivo === 'cyberlog'
                  ? cyberResposta.trim().length > 0
                  : quest.tipoDesafio === 'volume'
                  ? volAtual >= metaVol
                  : segAtual >= metaSeg;

              const cyberPayload = quest.cyberLogPayload || '0x41 0x52 0x49 0x53 0x45';
              const cyberHint =
                quest.cyberLogHint || 'ASCII Hex: 0x41=A, 0x52=R, 0x49=I, 0x53=S, 0x45=E.';

              return (
                <div
                  key={quest.id}
                  className={`bg-slate-950/85 border border-purple-500/35 rounded-2xl ${layout.spacing.cardPadding} space-y-3 sm:space-y-4 min-w-0`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className="px-2 py-0.5 rounded text-[10px] font-orbitron font-black border"
                          style={{
                            backgroundColor: `${rColor}18`,
                            borderColor: `${rColor}60`,
                            color: rColor,
                          }}
                        >
                          SOLDIER RANK {quest.soldierRank}
                        </span>
                        <span className="text-[11px] font-mono text-purple-300">
                          Chance {quest.chanceExtracaoPct}% · +{quest.bonusXpPassivoPct}% XP Passivo
                        </span>
                      </div>
                      <h5 className="font-orbitron font-bold text-white text-sm sm:text-base mt-1.5 truncate">
                        {quest.soldierNomeSugerido}
                      </h5>
                      <span className="text-xs text-slate-400 block truncate">
                        Origem: {quest.sessaoNome} ({quest.volumeSessaoKg.toLocaleString('pt-BR')} kg)
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => descartarShadowQuest(quest.id)}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-500 hover:text-rose-400 p-1.5 rounded-lg hover:bg-slate-800 cursor-pointer shrink-0"
                      aria-label="Dispensar extração"
                      title="Dispensar extração"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Mode Switcher (Desafio Rápido vs Cyber-Log) */}
                  {quest.tipoDesafio !== 'cyberlog' && (
                    <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-900 border border-slate-800 rounded-xl">
                      <button
                        type="button"
                        onClick={() => {
                          setModoQuest(prev => ({ ...prev, [quest.id]: 'finisher' }));
                          setErroQuest(prev => ({ ...prev, [quest.id]: '' }));
                        }}
                        className={`min-h-[36px] px-2.5 py-1.5 rounded-lg text-[11px] font-orbitron font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          modoAtivo === 'finisher'
                            ? 'bg-purple-500 text-slate-950'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {quest.tipoDesafio === 'volume' ? (
                          <Dumbbell className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span className="truncate">
                          {quest.tipoDesafio === 'volume' ? 'Log Volume' : 'Log Tempo'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setModoQuest(prev => ({ ...prev, [quest.id]: 'cyberlog' }));
                          setErroQuest(prev => ({ ...prev, [quest.id]: '' }));
                        }}
                        className={`min-h-[36px] px-2.5 py-1.5 rounded-lg text-[11px] font-orbitron font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                          modoAtivo === 'cyberlog'
                            ? 'bg-cyan-400 text-slate-950'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        <Terminal className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Cyber-Log</span>
                      </button>
                    </div>
                  )}

                  {/* Quick Challenge Description + Progress */}
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs font-orbitron">
                      <span className="text-amber-400 font-bold flex items-center gap-1.5 min-w-0">
                        {modoAtivo === 'cyberlog' ? (
                          <Terminal className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                        ) : quest.tipoDesafio === 'volume' ? (
                          <Dumbbell className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span className="truncate">
                          {modoAtivo === 'cyberlog' ? 'Desafio Cyber-Log' : quest.tituloDesafio}
                        </span>
                      </span>
                      <span className="font-mono text-slate-300 tabular-nums shrink-0">
                        {modoAtivo === 'cyberlog'
                          ? 'Decodificação'
                          : quest.tipoDesafio === 'volume'
                          ? `${volAtual} / ${metaVol} kg`
                          : `${segAtual} / ${metaSeg} s`}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 leading-snug">
                      {modoAtivo === 'cyberlog'
                        ? 'Decodifique o payload interceptado abaixo para converter esta sessão em um Shadow Soldier permanente.'
                        : quest.descricaoDesafio}
                    </p>

                    <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          pronto
                            ? 'bg-gradient-to-r from-emerald-500 to-cyan-400'
                            : 'bg-gradient-to-r from-purple-600 to-indigo-400'
                        }`}
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                  </div>

                  {/* Interactive Area: Cyber-Log OR Volume OR Time */}
                  {modoAtivo === 'cyberlog' ? (
                    <div className="space-y-2.5">
                      <div className="bg-black/80 border border-cyan-500/35 rounded-xl p-3 font-mono text-xs sm:text-sm text-cyan-300 tracking-wider select-all break-all">
                        {cyberPayload}
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setMostrarDicaCyberLog(prev => ({
                              ...prev,
                              [quest.id]: !prev[quest.id],
                            }))
                          }
                          className="text-[11px] font-mono text-amber-400 hover:text-amber-300 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          {dicaVisivel ? 'Ocultar dica' : 'Mostrar dica Cyber-Log'}
                        </button>
                      </div>

                      {dicaVisivel && (
                        <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-2 text-xs font-mono text-amber-200">
                          {cyberHint}
                        </div>
                      )}

                      <div>
                        <label
                          htmlFor={`squest-cyberlog-${quest.id}`}
                          className="text-[10px] font-orbitron text-slate-400 block mb-1 uppercase"
                        >
                          Log Decodificado
                        </label>
                        <input
                          id={`squest-cyberlog-${quest.id}`}
                          type="text"
                          placeholder="Digite o código decodificado..."
                          value={cyberResposta}
                          onChange={e => {
                            setCyberLogInputs(prev => ({
                              ...prev,
                              [quest.id]: e.target.value,
                            }));
                            if (erroQuest[quest.id]) {
                              setErroQuest(prev => ({ ...prev, [quest.id]: '' }));
                            }
                          }}
                          className="w-full min-h-[42px] bg-slate-900 border border-slate-700 focus:border-cyan-400 rounded-xl px-3 py-2 text-xs sm:text-sm font-mono text-white placeholder-slate-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  ) : quest.tipoDesafio === 'volume' ? (
                    <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-end gap-2">
                      <div className="min-w-0 sm:flex-1 sm:min-w-[85px]">
                        <label className="text-[10px] font-orbitron text-slate-400 block mb-1">
                          Carga (kg)
                        </label>
                        <input
                          type="number"
                          inputMode="decimal"
                          min={0}
                          max={500}
                          value={cargaInput[quest.id] ?? 20}
                          onChange={e =>
                            setCargaInput(prev => ({
                              ...prev,
                              [quest.id]: Math.max(0, Number(e.target.value) || 0),
                            }))
                          }
                          className="w-full min-h-[42px] bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-xs sm:text-sm font-mono text-white"
                        />
                      </div>
                      <div className="min-w-0 sm:flex-1 sm:min-w-[75px]">
                        <label className="text-[10px] font-orbitron text-slate-400 block mb-1">
                          Reps
                        </label>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={200}
                          value={repsInput[quest.id] ?? 12}
                          onChange={e =>
                            setRepsInput(prev => ({
                              ...prev,
                              [quest.id]: Math.max(0, Number(e.target.value) || 0),
                            }))
                          }
                          className="w-full min-h-[42px] bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-2 text-xs sm:text-sm font-mono text-white"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAdicionarSerieRapida(quest)}
                        className="col-span-2 sm:col-span-1 min-h-[42px] px-3.5 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-300 font-orbitron font-bold text-xs rounded-xl flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> Logar Série
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setTimerRodandoId(curr => (curr === quest.id ? null : quest.id))
                        }
                        className={`w-full sm:w-auto min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-orbitron font-bold flex items-center justify-center gap-1.5 cursor-pointer border ${
                          timerRodandoId === quest.id
                            ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                            : 'bg-slate-800 border-slate-700 text-cyan-300 hover:bg-slate-700'
                        }`}
                      >
                        {timerRodandoId === quest.id ? (
                          <>
                            <Pause className="w-3.5 h-3.5" /> Pausar Timer
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5" /> Iniciar Timer
                          </>
                        )}
                      </button>
                      <div className="flex items-center justify-between sm:justify-end gap-2">
                        <label className="text-[10px] font-orbitron text-slate-400">
                          Log manual (s):
                        </label>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={0}
                          max={600}
                          value={segAtual}
                          onChange={e =>
                            setSegundosLogados(prev => ({
                              ...prev,
                              [quest.id]: Math.max(0, Number(e.target.value) || 0),
                            }))
                          }
                          className="w-20 min-h-[40px] bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-mono text-white text-center"
                        />
                      </div>
                    </div>
                  )}

                  {erroQuest[quest.id] && (
                    <p className="text-xs text-rose-400 font-mono">{erroQuest[quest.id]}</p>
                  )}

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
                    <span className="text-[11px] font-mono text-slate-500">
                      Tentativas: {quest.tentativasRestantes}/3
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveCyberMiniGameQuest(quest)}
                      className="w-full sm:w-auto min-h-[44px] px-3.5 py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-300 font-orbitron font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Terminal className="w-3.5 h-3.5 shrink-0" /> Mini-Game Cyber-Log
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExtrair(quest)}
                      className={`w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl font-orbitron font-black text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        pronto
                          ? modoAtivo === 'cyberlog'
                            ? 'bg-gradient-to-r from-cyan-500 to-purple-500 hover:from-cyan-400 hover:to-purple-400 text-slate-950 shadow-lg shadow-cyan-500/25'
                            : 'bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-400 hover:to-indigo-400 text-white shadow-lg shadow-purple-500/25'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      {modoAtivo === 'cyberlog'
                        ? 'Decodificar & Extrair Sombra'
                        : 'ARISE! Extrair Sombra'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Permanent Shadow Soldiers Roster */}
      {shadowSoldiers.length > 0 && (
        <div className="space-y-3 pt-2 border-t border-slate-800 relative z-10">
          <h4 className="text-xs font-orbitron text-slate-300 uppercase tracking-wider font-bold flex items-center gap-2">
            <Shield className="w-4 h-4 text-purple-400" />
            Soldados das Sombras Permanentes ({shadowSoldiers.length})
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
            {shadowSoldiers.map(soldier => {
              const rColor = RANK_COLORS[soldier.rank] || '#a855f7';
              return (
                <div
                  key={soldier.id}
                  className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 sm:p-3.5 flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                    <div
                      className="w-9 h-9 rounded-lg flex items-center justify-center font-orbitron font-black text-sm border shrink-0"
                      style={{
                        backgroundColor: `${rColor}18`,
                        borderColor: `${rColor}60`,
                        color: rColor,
                      }}
                    >
                      {soldier.rank}
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs sm:text-sm font-orbitron font-bold text-white block truncate">
                        {soldier.nome}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400 block truncate">
                        {soldier.especialidade} · {soldier.volumeOrigemKg.toLocaleString('pt-BR')} kg
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-purple-500/15 border border-purple-400/30 text-purple-300 text-[11px] font-mono font-bold">
                      <CheckCircle2 className="w-3 h-3" /> +{soldier.bonusXpPassivoPct}% XP
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Cyber-Log Decryption Mini-Game Modal for Shadow Quests */}
      {activeCyberMiniGameQuest && (
        <ShadowExtraction
          challenge={criarCyberLogChallengeDeQuest(activeCyberMiniGameQuest)}
          variant="modal"
          confirmLabel="Concluir Extração"
          allowRetryOnTimeout
          onClose={() => setActiveCyberMiniGameQuest(null)}
          onSubmitDecryption={answer => {
            const res = tentarExtracaoSombra(activeCyberMiniGameQuest.id, {
              cyberLogResposta: answer,
              skipAudio: true,
            });
            if (!res.sucesso || !res.soldier) {
              return {
                sucesso: false,
                motivo: res.motivo,
              };
            }
            const novaLista = [res.soldier, ...(shadowSoldiers || [])];
            const novoBonusPct = calcularBonusPassivoSoldiersPct(novaLista, extractionPoints);
            setSoldierRecemExtraido(res.soldier);
            return {
              sucesso: true,
              extractionPoints,
              novoBonusPct,
            };
          }}
        />
      )}
    </div>
  );
};
