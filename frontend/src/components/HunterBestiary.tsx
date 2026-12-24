import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldAlert,
  Bug,
  KeyRound,
  Database,
  Globe,
  Lock,
  Unlock,
  CheckCircle2,
  Sparkles,
  Award,
  Lightbulb,
  Terminal,
  Trophy,
  Zap,
  ChevronRight,
} from 'lucide-react';
import { useJogador } from '../context/JogadorContext';
import { INITIAL_CONQUISTAS, SECURITY_CHALLENGES } from '../data/mockData';
import { SecurityChallenge } from '../types';
import { calcularConquistasDesbloqueadas } from '../utils/duelLogic';

type CategoriaFiltro = 'Todas' | SecurityChallenge['categoria'];

const RANK_COLORS: Record<string, string> = {
  E: '#94a3b8',
  D: '#38bdf8',
  C: '#a855f7',
  B: '#ec4899',
  A: '#f97316',
  S: '#f59e0b',
};

export const HunterBestiary: React.FC = () => {
  const navigate = useNavigate();
  const {
    desafiosResolvidos,
    resolverDesafioSeguranca,
    hacking,
    disciplina,
    totalTreinos,
    nivel,
    duelosHistorico,
  } = useJogador();

  const [categoriaFiltro, setCategoriaFiltro] = useState<CategoriaFiltro>('Todas');
  const [statusFiltro, setStatusFiltro] = useState<'todos' | 'pendentes' | 'neutralizados'>('todos');
  const [desafioAtivo, setDesafioAtivo] = useState<SecurityChallenge>(SECURITY_CHALLENGES[0]);
  const [respostaUsuario, setRespostaUsuario] = useState('');
  const [mostrarDica, setMostrarDica] = useState(false);
  const [feedback, setFeedback] = useState<{
    sucesso: boolean;
    texto: string;
    conquistasNovas?: string[];
  } | null>(null);

  const desafiosFiltrados = useMemo(() => {
    return SECURITY_CHALLENGES.filter(desafio => {
      const bateCat = categoriaFiltro === 'Todas' || desafio.categoria === categoriaFiltro;
      const resolvido = desafiosResolvidos.includes(desafio.id);
      const bateStatus =
        statusFiltro === 'todos' ||
        (statusFiltro === 'pendentes' && !resolvido) ||
        (statusFiltro === 'neutralizados' && resolvido);
      return bateCat && bateStatus;
    });
  }, [categoriaFiltro, statusFiltro, desafiosResolvidos]);

  const conquistasAtuais = useMemo(
    () =>
      calcularConquistasDesbloqueadas({
        conquistasBase: INITIAL_CONQUISTAS,
        totalTreinos,
        nivel,
        desafiosResolvidos,
        challengesCatalog: SECURITY_CHALLENGES,
        duelosHistorico: duelosHistorico || [],
      }),
    [totalTreinos, nivel, desafiosResolvidos, duelosHistorico]
  );

  const conquistasSeguranca = conquistasAtuais.filter(c => ['c6', 'c7', 'c8'].includes(c.id));

  const xpTotalPossivel = SECURITY_CHALLENGES.reduce((acc, d) => acc + d.xpReconmpensa, 0);
  const xpConquistado = SECURITY_CHALLENGES.filter(d => desafiosResolvidos.includes(d.id)).reduce(
    (acc, d) => acc + d.xpReconmpensa,
    0
  );

  const getCategoriaIcon = (cat: SecurityChallenge['categoria']) => {
    switch (cat) {
      case 'Criptografia':
        return <KeyRound className="w-4 h-4 text-amber-400" />;
      case 'SQL Injection':
        return <Database className="w-4 h-4 text-rose-400" />;
      case 'XSS':
        return <Bug className="w-4 h-4 text-purple-400" />;
      case 'Autenticação':
        return <Lock className="w-4 h-4 text-cyan-400" />;
      case 'Redes':
        return <Globe className="w-4 h-4 text-emerald-400" />;
    }
  };

  const handleSelecionar = (desafio: SecurityChallenge) => {
    setDesafioAtivo(desafio);
    setRespostaUsuario('');
    setMostrarDica(false);
    setFeedback(null);
  };

  const handleSubmeter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!desafioAtivo) return;

    const acertou =
      respostaUsuario.trim().toLowerCase() === desafioAtivo.respostaCorreta.trim().toLowerCase();

    if (!acertou) {
      setFeedback({
        sucesso: false,
        texto: 'Contra-medida incorreta. A anomalia cibernética ainda está ativa — revise o enunciado ou consulte a dica.',
      });
      return;
    }

    const antesDesbloqueadas = new Set(
      conquistasAtuais.filter(c => c.desbloqueada).map(c => c.id)
    );
    const simuladoResolvidos = Array.from(new Set([...desafiosResolvidos, desafioAtivo.id]));
    const depoisConquistas = calcularConquistasDesbloqueadas({
      conquistasBase: INITIAL_CONQUISTAS,
      totalTreinos,
      nivel,
      desafiosResolvidos: simuladoResolvidos,
      challengesCatalog: SECURITY_CHALLENGES,
      duelosHistorico: duelosHistorico || [],
    });

    const novas = depoisConquistas
      .filter(c => c.desbloqueada && !antesDesbloqueadas.has(c.id))
      .map(c => c.titulo);

    resolverDesafioSeguranca(desafioAtivo.id, desafioAtivo.xpReconmpensa);

    setFeedback({
      sucesso: true,
      texto: `Anomalia ${desafioAtivo.criatura || desafioAtivo.titulo} neutralizada! +${desafioAtivo.xpReconmpensa} XP bônus, +2 Hacking e +1 Disciplina.`,
      conquistasNovas: novas,
    });
    setRespostaUsuario('');
  };

  const categorias: CategoriaFiltro[] = [
    'Todas',
    'Criptografia',
    'SQL Injection',
    'XSS',
    'Autenticação',
    'Redes',
  ];

  return (
    <div className="space-y-6 pb-20">
      {/* Bestiary Header */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-950 to-slate-900 border border-cyan-500/30 rounded-2xl p-4 sm:p-6 shadow-2xl relative overflow-hidden">
        <div className="absolute -top-20 -right-20 w-72 h-72 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-5">
          <div>
            <div className="flex items-center gap-2 text-cyan-400 text-[11px] sm:text-xs font-orbitron tracking-widest uppercase mb-1">
              <ShieldAlert className="w-4 h-4 shrink-0" /> HUNTER BESTIARY &bull; ANOMALIAS CIBERNÉTICAS
            </div>
            <h1 className="text-xl sm:text-3xl font-orbitron font-black text-white tracking-wide">
              BESTIÁRIO DE SEGURANÇA DO CAÇADOR
            </h1>
            <p className="text-slate-400 text-xs sm:text-sm mt-1 max-w-2xl">
              Cace vulnerabilidades de Criptografia, SQL Injection, XSS, Autenticação e Redes para ganhar bônus extras de XP e desbloquear conquistas raras.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-3 w-full lg:w-auto shrink-0">
            <div className="bg-slate-950/90 border border-slate-800 px-2.5 sm:px-3.5 py-2 sm:py-2.5 rounded-xl text-center">
              <span className="text-[10px] sm:text-[11px] font-orbitron text-slate-400 uppercase block">Caçadas</span>
              <span className="text-sm sm:text-lg font-black font-orbitron text-cyan-400 tabular-nums">
                {desafiosResolvidos.length}/{SECURITY_CHALLENGES.length}
              </span>
            </div>
            <div className="bg-slate-950/90 border border-slate-800 px-2.5 sm:px-3.5 py-2 sm:py-2.5 rounded-xl text-center">
              <span className="text-[10px] sm:text-[11px] font-orbitron text-slate-400 uppercase block">XP Coletado</span>
              <span className="text-sm sm:text-lg font-black font-orbitron text-amber-400 tabular-nums">
                {xpConquistado}
              </span>
              <span className="text-[10px] sm:text-[11px] font-mono text-slate-500 block">/ {xpTotalPossivel}</span>
            </div>
            <div className="bg-slate-950/90 border border-slate-800 px-2.5 sm:px-3.5 py-2 sm:py-2.5 rounded-xl text-center">
              <span className="text-[10px] sm:text-[11px] font-orbitron text-slate-400 uppercase block">Hacking</span>
              <span className="text-sm sm:text-lg font-black font-orbitron text-emerald-400 tabular-nums">
                {hacking}
              </span>
              <span className="text-[10px] sm:text-[11px] font-mono text-slate-500 block">DISC {disciplina}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Linked Cybersecurity Hunter Achievements Strip */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 text-xs font-orbitron font-bold uppercase tracking-wider text-amber-400">
            <Trophy className="w-4 h-4" /> Conquistas de Segurança Desbloqueáveis
          </div>
          <button
            onClick={() => navigate('/conquistas')}
            className="text-xs font-orbitron text-cyan-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer self-start sm:self-auto"
          >
            Ver Hall Completo <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {conquistasSeguranca.map(c => (
            <div
              key={c.id}
              className={`rounded-xl border p-3 flex items-start gap-3 transition-colors ${
                c.desbloqueada
                  ? 'bg-emerald-500/10 border-emerald-500/40'
                  : 'bg-slate-950/60 border-slate-800'
              }`}
            >
              <div
                className={`p-2 rounded-lg shrink-0 ${
                  c.desbloqueada
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : 'bg-slate-800 text-slate-500'
                }`}
              >
                {c.desbloqueada ? <CheckCircle2 className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              </div>
              <div className="min-w-0">
                <span className="text-xs font-orbitron font-bold text-white block truncate">
                  {c.titulo}
                </span>
                <span className="text-[11px] text-slate-400 block leading-snug mt-0.5">
                  {c.descricao}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Category & Status Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {categorias.map(cat => (
            <button
              key={cat}
              onClick={() => setCategoriaFiltro(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-orbitron font-semibold transition-all cursor-pointer border ${
                categoriaFiltro === cat
                  ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-md shadow-cyan-500/20'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white hover:border-slate-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 p-1 rounded-xl self-start">
          {(['todos', 'pendentes', 'neutralizados'] as const).map(st => (
            <button
              key={st}
              onClick={() => setStatusFiltro(st)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-orbitron font-semibold capitalize transition-colors cursor-pointer ${
                statusFiltro === st
                  ? 'bg-slate-800 text-amber-400'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Main Bestiary Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Creature Catalog List */}
        <div className="lg:col-span-5 space-y-3">
          {desafiosFiltrados.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-slate-400 text-sm">
              Nenhuma anomalia encontrada com os filtros atuais.
            </div>
          ) : (
            desafiosFiltrados.map(desafio => {
              const resolvido = desafiosResolvidos.includes(desafio.id);
              const ativo = desafioAtivo?.id === desafio.id;
              const rankCor = RANK_COLORS[desafio.rankAmeaca || 'D'] || '#38bdf8';

              return (
                <button
                  key={desafio.id}
                  type="button"
                  onClick={() => handleSelecionar(desafio)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all cursor-pointer flex items-start justify-between gap-3 ${
                    ativo
                      ? 'bg-slate-800/90 border-cyan-500 shadow-lg shadow-cyan-500/10'
                      : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className="px-2 py-0.5 rounded text-[10px] font-orbitron font-black border"
                        style={{
                          backgroundColor: `${rankCor}18`,
                          borderColor: `${rankCor}60`,
                          color: rankCor,
                        }}
                      >
                        RANK {desafio.rankAmeaca || 'D'}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500">
                        {desafio.codigoAmeaca || desafio.id.toUpperCase()}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-orbitron text-slate-300">
                        {getCategoriaIcon(desafio.categoria)}
                        {desafio.categoria}
                      </span>
                    </div>

                    <h3 className="text-sm sm:text-base font-orbitron font-bold text-white truncate">
                      {desafio.criatura || desafio.titulo}
                    </h3>
                    <p className="text-xs text-slate-400 line-clamp-1">{desafio.titulo}</p>

                    <div className="flex items-center gap-3 pt-1 text-xs font-mono">
                      <span className="text-amber-400 font-bold flex items-center gap-1">
                        <Zap className="w-3.5 h-3.5" /> +{desafio.xpReconmpensa} XP
                      </span>
                      {desafio.conquistaVinculada && (
                        <span className="text-slate-400 truncate">
                          Conquista: <strong className="text-cyan-300">{desafio.conquistaVinculada}</strong>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0">
                    {resolvido ? (
                      <span className="inline-flex items-center gap-1 bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 px-2 py-1 rounded-lg text-[10px] font-orbitron font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> CAÇADO
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 bg-amber-500/10 text-amber-400 border border-amber-500/30 px-2 py-1 rounded-lg text-[10px] font-orbitron font-bold">
                        <Lock className="w-3.5 h-3.5" /> ATIVO
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Bestiary Combat / Exploit Terminal */}
        <div className="lg:col-span-7">
          {desafioAtivo && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-7 space-y-5 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2 text-xs font-orbitron uppercase tracking-wider text-cyan-400">
                    {getCategoriaIcon(desafioAtivo.categoria)}
                    <span>{desafioAtivo.categoria}</span>
                    <span aria-hidden="true">&bull;</span>
                    <span>Dificuldade: {desafioAtivo.dificuldade}</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-orbitron font-black text-white mt-1">
                    {desafioAtivo.criatura ? `${desafioAtivo.criatura} — ` : ''}
                    {desafioAtivo.titulo}
                  </h2>
                </div>

                {desafiosResolvidos.includes(desafioAtivo.id) ? (
                  <div className="inline-flex items-center gap-1.5 bg-emerald-500/15 border border-emerald-500/40 px-3 py-1.5 rounded-xl text-emerald-400 text-xs font-orbitron font-bold shrink-0">
                    <Unlock className="w-4 h-4" /> AMEAÇA NEUTRALIZADA
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/30 px-3 py-1.5 rounded-xl text-amber-400 text-xs font-orbitron font-bold shrink-0">
                    <Sparkles className="w-4 h-4" /> +{desafioAtivo.xpReconmpensa} XP BÔNUS
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <p className="text-sm text-slate-300 leading-relaxed">{desafioAtivo.descricao}</p>
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 font-mono text-sm text-cyan-300">
                  <div className="flex items-center gap-1.5 text-[11px] font-orbitron text-slate-500 uppercase mb-1.5">
                    <Terminal className="w-3.5 h-3.5" /> Vetor de Ataque / Desafio
                  </div>
                  {desafioAtivo.enunciado}
                </div>
              </div>

              {feedback && (
                <div
                  className={`p-4 rounded-xl border text-sm space-y-2 ${
                    feedback.sucesso
                      ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                      : 'bg-rose-500/10 border-rose-500/40 text-rose-300'
                  }`}
                >
                  <p className="font-medium">{feedback.texto}</p>
                  {feedback.conquistasNovas && feedback.conquistasNovas.length > 0 && (
                    <div className="pt-1 flex flex-wrap gap-2">
                      {feedback.conquistasNovas.map(nome => (
                        <span
                          key={nome}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-orbitron font-bold"
                        >
                          <Award className="w-3.5 h-3.5" /> Conquista Desbloqueada: {nome}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {!desafiosResolvidos.includes(desafioAtivo.id) ? (
                <form onSubmit={handleSubmeter} className="space-y-4">
                  {desafioAtivo.opcoes ? (
                    <div className="space-y-2">
                      <span className="text-xs font-orbitron text-slate-400 uppercase block">
                        Selecione a contramedida ou decodificação correta:
                      </span>
                      {desafioAtivo.opcoes.map((opcao, idx) => (
                        <label
                          key={idx}
                          className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                            respostaUsuario === opcao
                              ? 'bg-cyan-500/15 border-cyan-500 text-white'
                              : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <input
                            type="radio"
                            name="bestiaryAnswer"
                            value={opcao}
                            checked={respostaUsuario === opcao}
                            onChange={() => setRespostaUsuario(opcao)}
                            className="text-cyan-500 bg-slate-900 border-slate-700"
                          />
                          <span className="text-sm font-mono">{opcao}</span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <div>
                      <label className="text-xs font-orbitron text-slate-400 uppercase block mb-1.5">
                        Payload / Resposta:
                      </label>
                      <input
                        type="text"
                        value={respostaUsuario}
                        onChange={e => setRespostaUsuario(e.target.value)}
                        placeholder="Digite sua resposta..."
                        className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white font-mono text-sm focus:outline-none focus:border-cyan-400"
                      />
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setMostrarDica(!mostrarDica)}
                      className="text-xs text-amber-400 hover:text-amber-300 flex items-center gap-1.5 cursor-pointer font-orbitron"
                    >
                      <Lightbulb className="w-4 h-4" />
                      {mostrarDica ? 'Ocultar Pista Forense' : 'Consultar Pista Forense'}
                    </button>

                    <button
                      type="submit"
                      disabled={!respostaUsuario.trim()}
                      className="px-6 py-3 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-orbitron font-black text-xs sm:text-sm rounded-xl shadow-lg shadow-cyan-500/20 transition-all cursor-pointer"
                    >
                      NEUTRALIZAR AMEAÇA (+{desafioAtivo.xpReconmpensa} XP)
                    </button>
                  </div>
                </form>
              ) : (
                <div className="bg-slate-950/70 border border-emerald-500/25 rounded-xl p-4 flex items-center justify-between gap-4">
                  <div className="text-xs text-slate-300 font-mono">
                    Registro confirmado no Bestiário. Recompensa de{' '}
                    <strong className="text-amber-400">+{desafioAtivo.xpReconmpensa} XP</strong> já creditada ao seu perfil.
                  </div>
                  <Award className="w-6 h-6 text-emerald-400 shrink-0" />
                </div>
              )}

              {mostrarDica && (
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 text-xs font-mono text-amber-200 leading-relaxed">
                  <strong className="font-orbitron text-amber-400 block mb-1">
                    PISTA DE INTELIGÊNCIA:
                  </strong>
                  {desafioAtivo.dica}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
