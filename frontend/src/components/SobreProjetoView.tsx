import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Dumbbell,
  Swords,
  Ghost,
  Shield,
  Smartphone,
  FileText,
  Calculator,
  Scale,
  CheckCircle2,
  Circle,
  Heart,
  Share2,
  Copy,
  Check,
  ArrowRight,
  Users,
  Sparkles,
  Terminal,
  Download,
} from 'lucide-react';
import { useJogador } from '../context/JogadorContext';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import { PWAInstallButton } from './PWAInstallButton';

type ShareFormat = 'social' | 'cartaz' | 'readme';

const SOCIAL_POST_TEXT = `Solo Legends — Seu treino, sua jornada, sua comunidade.

100% gratuito e offline-first, unindo:
• Treino Profissional: registro ao vivo de séries, PRs, 1RM, medidas e exportação PDF
• Sistema Hunter RPG: XP, níveis, ranks, atributos, Shadow Quests e Duelos de Rank
• PWA instalável no celular e backup completo em JSON

Sem paywalls e com seus dados sempre seus.`;

const LAUNCH_POSTER_TEXT = `SOLO LEGENDS — LANÇAMENTO OFICIAL
Ciência do Treino + Jornada do Caçador

• Treino profissional + progressão Hunter RPG sincronizados em tempo real
• 60+ exercícios, calculadora de 1RM, cronômetro inteligente e PDF
• Shadow Quests com Cyber-Log, Duelos de Rank e Hunter Bestiary
• 100% gratuito, PWA offline-first e apoiado pela comunidade`;

const README_SNIPPET = `# Solo Legends

> Seu treino, sua jornada, sua comunidade — 100% gratuito, offline-first e apoiado por você.

- Plataforma Unificada: Ciência do treino de força + RPG Hunter em tempo real
- Treino Profissional: sessões ao vivo, 1RM, medidas, 60+ exercícios e PDF
- Recursos Exclusivos: Shadow Quests (Cyber-Log), Duelos de Rank e Hunter Bestiary
- Multiplataforma: Web, PWA instalável, Offline-first e exportação JSON`;

export const SobreProjetoView: React.FC = () => {
  const navigate = useNavigate();
  const layout = useResponsiveLayout();
  const { totalTreinos, nivel, rank } = useJogador();

  const [shareFormat, setShareFormat] = useState<ShareFormat>('social');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [shareStatus, setShareStatus] = useState<string | null>(null);

  const handleCopyText = async (id: string, text: string, label: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
      setCopiedId(id);
      setShareStatus(`${label} copiado para a área de transferência.`);
      window.setTimeout(() => setCopiedId(null), 2200);
    } catch {
      setShareStatus('Não foi possível copiar automaticamente neste navegador.');
    }
  };

  const handleNativeShare = async () => {
    const shareUrl = typeof window !== 'undefined' ? window.location.origin : '';
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Solo Legends — Treino Profissional & RPG',
          text: SOCIAL_POST_TEXT,
          url: shareUrl,
        });
        setShareStatus('Compartilhamento aberto com sucesso.');
        return;
      }
      await handleCopyText('share-url', `${SOCIAL_POST_TEXT}\n\n${shareUrl}`, 'Convite com link');
    } catch {
      setShareStatus('Compartilhamento cancelado.');
    }
  };

  const activeShareText =
    shareFormat === 'social'
      ? SOCIAL_POST_TEXT
      : shareFormat === 'cartaz'
      ? LAUNCH_POSTER_TEXT
      : README_SNIPPET;

  const roadmapPhases = [
    {
      phase: 'Fase 1 — Base Sólida',
      status: 'Concluída',
      done: true,
      items: [
        { label: 'Treino profissional completo (sessões, PRs, descanso, 1RM e medidas)', done: true },
        { label: 'Sistema Hunter RPG (XP, níveis, ranks, atributos, Shadow Quests e Duelos)', done: true },
        { label: 'Sincronização e exportação/importação JSON', done: true },
        { label: 'PWA instalável para celular e uso offline-first', done: true },
        { label: 'Relatórios em PDF e gráficos de sobrecarga', done: true },
      ],
    },
    {
      phase: 'Fase 2 — Comunidade & Destaques',
      status: 'Em andamento',
      done: false,
      items: [
        { label: 'Página oficial de apresentação, roteiro e links de apoio', done: true },
        { label: 'Canal da comunidade para compartilhar evolução', done: false },
        { label: 'Galeria de conquistas da comunidade', done: false },
        { label: 'Desafios mensais coletivos', done: false },
        { label: 'Publicação nas lojas mobile (Google Play / App Store)', done: false },
      ],
    },
    {
      phase: 'Fase 3 — Expansão',
      status: 'Planejada',
      done: false,
      items: [
        { label: 'Sincronização em nuvem opcional', done: false },
        { label: 'Integração com smartwatches', done: false },
        { label: 'Planos personalizados adaptativos', done: false },
        { label: 'Biblioteca de vídeos de exercícios', done: false },
        { label: 'Parcerias com marcas fitness', done: false },
      ],
    },
  ];

  const supportChannels = [
    {
      id: 'pix',
      title: 'Pix Direto',
      description: 'Contribuição imediata sem taxas para manter infraestrutura e desenvolvimento.',
      actionLabel: 'Copiar Texto de Apoio',
      payload: 'Apoio voluntário ao Solo Legends (treino 100% gratuito e offline-first).',
    },
    {
      id: 'kofi',
      title: 'Buy Me a Coffee / Ko-fi',
      description: 'Canal planejado para apoiadores internacionais em moeda global.',
      actionLabel: 'Em preparação',
      payload: '',
    },
    {
      id: 'apoiase',
      title: 'Apoia.se Recorrente',
      description: 'Apoio mensal com metas transparentes compartilhadas com a comunidade.',
      actionLabel: 'Em preparação',
      payload: '',
    },
    {
      id: 'share',
      title: 'Indicar para um Amigo',
      description: 'A forma mais direta de fortalecer o projeto é convidar parceiros de treino.',
      actionLabel: 'Compartilhar Agora',
      payload: 'share',
    },
  ];

  const participationTiers = [
    { tier: 'Usuário', role: 'Usa o app, registra seus treinos e evolui — já faz parte da jornada.' },
    { tier: 'Compartilhador', role: 'Indica o Solo Legends para amigos e publica sua evolução.' },
    { tier: 'Apoiador', role: 'Contribui voluntariamente com qualquer valor quando puder.' },
    { tier: 'Construtor', role: 'Sugere ideias, reporta bugs ou colabora com código e exercícios.' },
    { tier: 'Patrono da Jornada', role: 'Apoio recorrente que sustenta as próximas fases do projeto.' },
  ];

  return (
    <div
      data-responsive-density={layout.density}
      className={`${layout.spacing.pageStack} max-w-6xl mx-auto pb-12`}
    >
      {/* Hero Section */}
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 lg:p-10 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 font-medium">
              <span className="text-amber-400 font-orbitron font-bold">Solo Legends</span>
              <span aria-hidden="true">&middot;</span>
              <span>100% Gratuito</span>
              <span aria-hidden="true">&middot;</span>
              <span>Offline-First</span>
              <span aria-hidden="true">&middot;</span>
              <span>Apoio Comunitário</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-orbitron font-black text-white tracking-tight leading-tight text-balance">
              Seu treino, sua jornada, sua comunidade.
            </h1>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              O Solo Legends une o acompanhamento esportivo de força com um sistema de progressão em RPG inspirado em Solo Leveling. Todos os recursos são gratuitos, privados no seu dispositivo e sincronizados em tempo real.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/treinos')}
              className="min-h-[44px] px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-orbitron font-black text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Iniciar Treino Agora</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
            <button
              type="button"
              onClick={handleNativeShare}
              className="min-h-[44px] px-5 py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold text-xs sm:text-sm rounded-xl flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Share2 className="w-4 h-4 shrink-0" />
              <span>Compartilhar Projeto</span>
            </button>
          </div>
        </div>

        {/* Clean 4-column status strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-slate-800">
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5">
            <span className="text-xs text-slate-400 block">Sistema Padrão</span>
            <div className="mt-1 flex items-center justify-between gap-2">
              <span className="text-sm font-orbitron font-bold text-amber-400">
                Solo Legends RPG
              </span>
            </div>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5">
            <span className="text-xs text-slate-400 block">Seu Progresso Local</span>
            <span className="mt-1 text-sm font-orbitron font-bold text-emerald-400 tabular-nums block">
              Rank {rank} &middot; Nv {nivel} &middot; {totalTreinos} treinos
            </span>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5">
            <span className="text-xs text-slate-400 block">Acesso e Modelo</span>
            <span className="mt-1 text-sm font-bold text-white block">
              Sem paywall &middot; Dados locais
            </span>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between gap-2">
            <div>
              <span className="text-xs text-slate-400 block">Instalação Offline</span>
              <span className="mt-1 text-sm font-bold text-cyan-300 block">PWA Pronto</span>
            </div>
            <PWAInstallButton compact />
          </div>
        </div>

        {shareStatus && (
          <p className="text-xs text-emerald-300 font-medium" role="status">
            {shareStatus}
          </p>
        )}
      </section>

      {/* 01. Unified Strength & Hunter RPG Core */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-lg sm:text-xl font-orbitron font-bold text-white">
              01. Treino de Força &amp; Progressão Hunter Unificados
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
              Registre séries, cargas, recordes e descanso enquanto evolui XP, atributos e ranks automaticamente.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Strength Training Column (2 cols span on desktop) */}
          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Dumbbell className="w-5 h-5 text-emerald-400 shrink-0" />
                <h3 className="text-base font-orbitron font-bold text-white">
                  Solo Legends &middot; Treino Profissional
                </h3>
              </div>
              <button
                type="button"
                onClick={() => navigate('/exercicios')}
                className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 cursor-pointer whitespace-nowrap"
              >
                Abrir Biblioteca
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm text-slate-300">
              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-1">
                <span className="font-semibold text-white block">Sessão Ao Vivo &amp; Descanso</span>
                <p className="text-xs text-slate-400">
                  Registro série a série com carga anterior, recordes automáticos e cronômetro com alerta sonoro.
                </p>
              </div>
              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-1">
                <span className="font-semibold text-white block">Divisões &amp; 60+ Exercícios</span>
                <p className="text-xs text-slate-400">
                  Modelos PPL, ABCD e Upper/Lower, além de biblioteca completa com foco muscular.
                </p>
              </div>
              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-1">
                <span className="font-semibold text-white flex items-center gap-1.5">
                  <Calculator className="w-3.5 h-3.5 text-cyan-400" /> Calculadora 1RM &amp; Gráficos
                </span>
                <p className="text-xs text-slate-400">
                  Estimativa de repetição máxima e curvas de sobrecarga progressiva.
                </p>
              </div>
              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-1">
                <span className="font-semibold text-white flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5 text-amber-400" /> Medidas &amp; Exportação PDF
                </span>
                <p className="text-xs text-slate-400">
                  Acompanhamento de peso, gordura e circunferências com relatórios em PDF.
                </p>
              </div>
            </div>
          </div>

          {/* Hunter RPG Column */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-400 shrink-0" />
                <h3 className="text-base font-orbitron font-bold text-white">
                  Hunter RPG
                </h3>
              </div>
              <button
                type="button"
                onClick={() => navigate('/ajustes')}
                className="text-xs font-semibold text-amber-400 hover:text-amber-300 cursor-pointer whitespace-nowrap"
              >
                Customizar
              </button>
            </div>

            <ul className="space-y-2.5 text-xs sm:text-sm text-slate-300">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>Ranks progressivos (E até S) com insígnias e cores dinâmicas.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>6 atributos: Força, Resistência, Agilidade, Disciplina, Vitalidade e Hacking.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>Molduras desbloqueáveis para o RankBadge conforme você sobe de nível.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>Conquistas e efeitos sonoros RPG via Web Audio API.</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* 02. Exclusive Systems */}
      <section className="space-y-4">
        <h2 className="text-lg sm:text-xl font-orbitron font-bold text-white">
          02. Recursos Exclusivos do Sistema
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-purple-400 font-orbitron font-bold text-sm">
                <Ghost className="w-4 h-4 shrink-0" />
                <span>Shadow Quests &amp; Cyber-Log</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Treinos finalizados acionam chances probabilísticas de Shadow Extraction. Resolva o desafio Cyber-Log para converter a sessão em um Shadow Soldier com bônus passivo permanente de XP.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="text-xs font-semibold text-purple-300 hover:text-purple-200 inline-flex items-center gap-1 cursor-pointer self-start"
            >
              <span>Ver no Painel</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-cyan-400 font-orbitron font-bold text-sm">
                <Swords className="w-4 h-4 shrink-0" />
                <span>Duelos de Rank</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Ranking semanal agregado do histórico de treinos. Desafie Shadow Ghosts anonimizados ou seus próprios recordes em um comparativo visual em tempo real.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/duelos')}
              className="text-xs font-semibold text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1 cursor-pointer self-start"
            >
              <span>Abrir Arena de Duelos</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-emerald-400 font-orbitron font-bold text-sm">
                <Terminal className="w-4 h-4 shrink-0" />
                <span>Hunter Bestiary &amp; CTF</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Desafios práticos de segurança da informação e lógica que fortalecem o atributo Hacking e concedem XP extra fora da academia.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/bestiario')}
              className="text-xs font-semibold text-emerald-300 hover:text-emerald-200 inline-flex items-center gap-1 cursor-pointer self-start"
            >
              <span>Explorar Bestiário</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* 03. Free + Community Support Model */}
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-7 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-lg sm:text-xl font-orbitron font-bold text-white flex items-center gap-2">
              <Heart className="w-5 h-5 text-amber-400 shrink-0" />
              <span>03. Modelo 100% Gratuito &amp; Apoio Comunitário</span>
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              Todo mundo pode usar. Quem pode, apoia. Todos crescem juntos.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/ajustes')}
            className="min-h-[40px] px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-center whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400" />
            <span>Exportar Meus Dados (JSON)</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {[
            { title: 'Sempre gratuito', desc: 'Sem muros pagos ou recursos bloqueados.' },
            { title: 'Apoio voluntário', desc: 'Contribuição livre para quem valoriza o app.' },
            { title: 'Transparência total', desc: 'Custos e metas abertos à comunidade.' },
            { title: 'Seus dados são seus', desc: 'Zero venda de dados; backup JSON imediato.' },
            { title: 'Comunidade primeiro', desc: 'Evolução guiada pelo feedback de quem treina.' },
          ].map(item => (
            <div key={item.title} className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 space-y-1">
              <span className="text-xs font-orbitron font-bold text-amber-300 block">{item.title}</span>
              <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          {supportChannels.map(channel => (
            <div
              key={channel.id}
              className="bg-slate-950/70 border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <h3 className="text-sm font-orbitron font-bold text-white">{channel.title}</h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">{channel.description}</p>
              </div>

              {channel.payload === 'share' ? (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-300 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>{channel.actionLabel}</span>
                </button>
              ) : channel.payload ? (
                <button
                  type="button"
                  onClick={() => handleCopyText(channel.id, channel.payload, channel.title)}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedId === channel.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedId === channel.id ? 'Copiado' : channel.actionLabel}</span>
                </button>
              ) : (
                <span className="text-xs font-mono text-slate-500">{channel.actionLabel}</span>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 04. Roadmap & Community Participation */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="text-lg font-orbitron font-bold text-white">
            04. Roteiro de Crescimento
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {roadmapPhases.map(phase => (
              <div
                key={phase.phase}
                className="bg-slate-950/75 border border-slate-800 rounded-xl p-4 space-y-3"
              >
                <div>
                  <span className="text-[11px] font-mono text-amber-400 block">{phase.status}</span>
                  <h3 className="text-sm font-orbitron font-bold text-white mt-0.5">{phase.phase}</h3>
                </div>
                <ul className="space-y-2 text-xs text-slate-300">
                  {phase.items.map(item => (
                    <li key={item.label} className="flex items-start gap-2">
                      {item.done ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-3.5 h-3.5 text-slate-600 shrink-0 mt-0.5" />
                      )}
                      <span className={item.done ? 'text-slate-200' : 'text-slate-400'}>
                        {item.label}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="text-lg font-orbitron font-bold text-white flex items-center gap-2">
            <Users className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>Como Participar</span>
          </h2>

          <div className="space-y-2.5">
            {participationTiers.map(item => (
              <div key={item.tier} className="bg-slate-950/75 border border-slate-800 rounded-xl p-3">
                <span className="text-xs font-orbitron font-bold text-white block">{item.tier}</span>
                <span className="text-xs text-slate-400 block mt-0.5">{item.role}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 05. Shareable Presentation Kit (Social / Launch Poster / README) */}
      <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-orbitron font-bold text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-amber-400 shrink-0" />
              <span>05. Kit de Divulgação &amp; README</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Escolha um formato pronto para copiar e compartilhar o Solo Legends no GitHub ou redes sociais.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-950 border border-slate-800 rounded-xl self-start sm:self-center">
            {[
              { id: 'social' as const, label: 'Redes Sociais' },
              { id: 'cartaz' as const, label: 'Cartaz' },
              { id: 'readme' as const, label: 'README' },
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setShareFormat(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  shareFormat === tab.id
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <pre className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-xs font-mono text-slate-200 whitespace-pre-wrap leading-relaxed overflow-x-auto">
          {activeShareText}
        </pre>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Smartphone className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Compatível com Web, Android e iOS via PWA.</span>
          </div>
          <button
            type="button"
            onClick={() => handleCopyText('kit-text', activeShareText, 'Texto de divulgação')}
            className="min-h-[40px] px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-xs font-orbitron font-bold text-white inline-flex items-center gap-2 cursor-pointer"
          >
            {copiedId === 'kit-text' ? (
              <Check className="w-4 h-4 text-emerald-400" />
            ) : (
              <Copy className="w-4 h-4 text-amber-400" />
            )}
            <span>{copiedId === 'kit-text' ? 'Copiado!' : 'Copiar Texto'}</span>
          </button>
        </div>
      </section>
    </div>
  );
};
