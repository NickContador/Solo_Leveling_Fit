import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useJogador } from '../context/JogadorContext';
import { Settings, Download, Upload, RefreshCw, AlertTriangle, CheckCircle2, Shield, User, Smartphone, Volume2, VolumeX, Palette, Sparkles, Lock, Check, Heart, ArrowRight } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import { RankBadge } from './RankBadge';
import { RANK_BADGE_COLORS, getRankBadgeFrames, resolveRankBadgeVisual } from '../utils/rankBadgeConfig';
import { useAudioFeedback } from '../hooks/useAudioFeedback';
import { useScreenProfile } from '../context/ScreenProfileContext';
import { APP_BUILD_ID, CURRENT_SCHEMA_VERSION } from '../services/appUpdate';
import type { DensityPreference } from '../config/screenProfiles';
import { exportarBackupUnificado, importarBackupUnificado } from '../services/ascendBridge';
import { salvarLocal } from '../services/persistenciaService';

export const ConfiguracoesView: React.FC = () => {
  const navigate = useNavigate();
  const {
    resetarProgresso,
    nome,
    nivel,
    tituloRank,
    totalTreinos,
    exportarFichaCacadorJson,
    importarFichaCacadorJson,
    aplicarModeloDivisao,
    corRank,
    rankBadgeConfig,
    atualizarRankBadgeConfig,
    jogador,
  } = useJogador();
  const {
    isMuted: somMutado,
    toggleMute: alternarSomMutado,
    playLevelUpSound,
    playSetCompleteSound,
    playShadowQuestVictorySound,
    playChallengeSuccessSound,
    playHackerAccessSound,
  } = useAudioFeedback();
  const { profile, setDensityPreference } = useScreenProfile();
  const [confirmarReset, setConfirmarReset] = useState(false);
  const [importJsonInput, setImportJsonInput] = useState('');
  const [mensagemStatus, setMensagemStatus] = useState<string | null>(null);
  const [ultimoBackupEm, setUltimoBackupEm] = useState<string | null>(() => {
    try { return localStorage.getItem('solo_legends_ultimo_backup_em'); } catch { return null; }
  });

  const { corAtiva, corId, molduraAtiva } = resolveRankBadgeVisual({
    config: rankBadgeConfig,
    corRank,
    nivel,
  });
  const framesComStatus = getRankBadgeFrames(nivel);

  const handleExportarDados = () => {
    try {
      const dataStr = exportarBackupUnificado(jogador);
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `solo_legends_backup_${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
      const agora = new Date().toISOString();
      try { localStorage.setItem('solo_legends_ultimo_backup_em', agora); } catch {}
      setUltimoBackupEm(agora);
      setMensagemStatus('✅ Backup completo exportado com sucesso!');
    } catch {
      setMensagemStatus('❌ Erro ao exportar dados.');
    }
  };

  const handleExportarFichaCacador = () => {
    try {
      const dataStr = exportarFichaCacadorJson();
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'ficha_cacador.json';
      link.click();
      URL.revokeObjectURL(url);
      setMensagemStatus('✅ ficha_cacador.json exportada com sucesso para uso no terminal Linux!');
    } catch {
      setMensagemStatus('❌ Erro ao exportar ficha_cacador.json.');
    }
  };

  const handleImportarDados = () => {
    try {
      if (!importJsonInput.trim()) return;

      // Testa se é o formato ficha_cacador.json
      if (importJsonInput.includes('"treinos"')) {
        const sucesso = importarFichaCacadorJson(importJsonInput);
        if (sucesso) {
          setMensagemStatus('✅ ficha_cacador.json importada com sucesso!');
          setTimeout(() => window.location.reload(), 1000);
          return;
        }
      }

      const resultado = importarBackupUnificado(importJsonInput, jogador);
      if (resultado.ok && resultado.state) {
        salvarLocal(resultado.state);
        setMensagemStatus(`✅ ${resultado.message} Recarregando...`);
        setTimeout(() => window.location.reload(), 1000);
      } else {
        setMensagemStatus(`❌ ${resultado.message}`);
      }
    } catch {
      setMensagemStatus('❌ Erro ao processar JSON.');
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6 pb-20 max-w-3xl mx-auto">
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border border-slate-800 p-4 sm:p-6 rounded-2xl shadow-xl flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 text-amber-400 text-xs font-orbitron tracking-widest uppercase mb-1">
            <Settings className="w-4 h-4" /> CONFIGURAÇÕES DO SISTEMA
          </div>
          <h1 className="text-xl sm:text-2xl font-orbitron font-extrabold text-white">
            AJUSTES & SEGURANÇA DO CAÇADOR
          </h1>
        </div>
      </div>

      {mensagemStatus && (
        <div className="bg-slate-900 border border-slate-700 p-4 rounded-xl text-sm flex items-center gap-3 text-white">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span>{mensagemStatus}</span>
        </div>
      )}

      {/* Profile Info Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
        <h3 className="text-sm font-orbitron text-slate-300 font-bold flex items-center gap-2">
          <User className="w-4 h-4 text-amber-400" /> Informações do Caçador
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
            <span className="text-xs text-slate-400 block font-orbitron">NOME DO CAÇADOR</span>
            <span className="text-white font-bold text-base mt-1 block">{nome}</span>
          </div>
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
            <span className="text-xs text-slate-400 block font-orbitron">PATAMAR ATUAL</span>
            <span className="text-amber-400 font-bold text-base mt-1 block">{tituloRank} (Nível {nivel})</span>
          </div>
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
            <span className="text-xs text-slate-400 block font-orbitron">TOTAL DE TREINOS</span>
            <span className="text-white font-bold text-base mt-1 block">{totalTreinos} sessões</span>
          </div>
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
            <span className="text-xs text-slate-400 block font-orbitron">VERSÃO DO SISTEMA</span>
            <span className="text-cyan-400 font-bold text-base mt-1 block font-mono">
              Solo Legends v0.3.0 · dados v{CURRENT_SCHEMA_VERSION}
            </span>
          </div>
        </div>
        <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            {somMutado ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-amber-400" />}
            <span>Efeitos sonoros RPG (Level Up), Cyber-Log (Hacker Access) e Timer.</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={playLevelUpSound}
              disabled={somMutado}
              className="px-3 py-2 min-h-[40px] rounded-xl border border-amber-500/35 bg-amber-500/10 hover:bg-amber-500/20 disabled:opacity-40 text-[11px] font-orbitron font-bold text-amber-300 cursor-pointer"
            >
              Testar Level Up
            </button>
            <button
              type="button"
              onClick={playSetCompleteSound}
              disabled={somMutado}
              className="px-3 py-2 min-h-[40px] rounded-xl border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 disabled:opacity-40 text-[11px] font-orbitron font-bold text-emerald-300 cursor-pointer"
            >
              Testar Série Concluída
            </button>
            <button
              type="button"
              onClick={playShadowQuestVictorySound}
              disabled={somMutado}
              className="px-3 py-2 min-h-[40px] rounded-xl border border-purple-500/35 bg-purple-500/10 hover:bg-purple-500/20 disabled:opacity-40 text-[11px] font-orbitron font-bold text-purple-300 cursor-pointer"
            >
              Testar Vitória Shadow
            </button>
            <button
              type="button"
              onClick={playChallengeSuccessSound}
              disabled={somMutado}
              className="px-3 py-2 min-h-[40px] rounded-xl border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 disabled:opacity-40 text-[11px] font-orbitron font-bold text-emerald-300 cursor-pointer"
            >
              Testar Desafio
            </button>
            <button
              type="button"
              onClick={playHackerAccessSound}
              disabled={somMutado}
              className="px-3 py-2 min-h-[40px] rounded-xl border border-cyan-500/35 bg-cyan-500/10 hover:bg-cyan-500/20 disabled:opacity-40 text-[11px] font-orbitron font-bold text-cyan-300 cursor-pointer"
            >
              Testar Hacker Access
            </button>
            <button
              type="button"
              onClick={alternarSomMutado}
              className={`w-full sm:w-auto px-3.5 py-2 min-h-[42px] rounded-xl border text-xs font-orbitron font-bold transition-colors cursor-pointer ${
                somMutado
                  ? 'bg-rose-500/15 border-rose-500/40 text-rose-300 hover:bg-rose-500/25'
                  : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25'
              }`}
            >
              {somMutado ? 'Áudio Silenciado (Ativar)' : 'Áudio Ativo (Silenciar)'}
            </button>
          </div>
        </div>
        <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Smartphone className="w-4 h-4 text-emerald-400" />
            <span>Instale no celular ou desktop para uso offline como aplicativo.</span>
          </div>
          <PWAInstallButton />
        </div>
        <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Heart className="w-4 h-4 text-amber-400" />
            <span>Conheça a visão geral, o roteiro de crescimento e como apoiar o projeto.</span>
          </div>
          <button
            type="button"
            onClick={() => navigate('/sobre')}
            className="px-3.5 py-2 min-h-[40px] rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-300 text-xs font-orbitron font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>Sobre &amp; Apoio</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Layout adaptativo e atualizações automáticas */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-orbitron text-slate-200 font-bold flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-amber-400" />
              Layout por Tela &amp; Atualizações
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              A interface se adapta ao tamanho, orientação e toque do seu dispositivo. Você pode fixar uma densidade se preferir.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 text-[11px] text-slate-400">
          <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800">
            Tela: <strong className="text-slate-200">{profile.format}</strong>
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800">
            Orientação: <strong className="text-slate-200">{profile.orientation}</strong>
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800">
            Navegação: <strong className="text-slate-200">{profile.navMode}</strong>
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800">
            {profile.width}×{profile.height}px
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800">
            Versão: <strong className="text-slate-200">{(import.meta.env.VITE_APP_VERSION as string) || '0.0.0'}</strong>
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800">
            Build: <strong className="text-slate-200 font-mono">{APP_BUILD_ID}</strong>
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800">
            Dados: <strong className="text-slate-200">v{CURRENT_SCHEMA_VERSION}</strong>
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(
            [
              { id: 'auto', label: 'Automático', hint: 'Segue a tela' },
              { id: 'compact', label: 'Compacto', hint: 'Mais conteúdo' },
              { id: 'comfortable', label: 'Confortável', hint: 'Equilibrado' },
              { id: 'spacious', label: 'Amplo', hint: 'Mais respiro' },
            ] as { id: DensityPreference; label: string; hint: string }[]
          ).map(opcao => {
            const ativo = profile.densityPreference === opcao.id;
            return (
              <button
                key={opcao.id}
                type="button"
                onClick={() => setDensityPreference(opcao.id)}
                aria-pressed={ativo}
                className={`min-h-[52px] px-3 py-2 rounded-xl border text-left cursor-pointer transition-colors ${
                  ativo
                    ? 'bg-amber-400/15 border-amber-400/50 text-amber-300'
                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <span className="block text-xs font-bold font-orbitron">{opcao.label}</span>
                <span className="block text-[11px] text-slate-400">{opcao.hint}</span>
              </button>
            );
          })}
        </div>

        <div className="bg-emerald-500/5 border border-emerald-500/25 rounded-xl p-3 flex items-start gap-2.5 text-xs text-slate-300">
          <RefreshCw className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <span>
            <strong className="text-emerald-300">Atualização contínua:</strong> quando o app ou o PWA recebe uma versão nova,
            seus treinos, XP, rotinas, medidas, RankBadge e preferências são migrados automaticamente (esquema v{CURRENT_SCHEMA_VERSION})
            sem apagar nada. Faça o Backup Total antes de limpar o navegador ou trocar de aparelho.
          </span>
        </div>
      </div>

      {/* RankBadge Customization (Frames & Color Themes) */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4 sm:space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-orbitron text-slate-200 font-bold flex items-center gap-2">
              <Palette className="w-4 h-4" style={{ color: corAtiva }} />
              Estilo &amp; Molduras do RankBadge
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Escolha o tema de cores e selecione molduras visuais desbloqueadas conforme o nível do seu Caçador.
            </p>
          </div>
          <span className="text-[11px] font-mono text-amber-400 font-bold shrink-0">
            Nível Atual: {nivel} &bull; {framesComStatus.filter(f => f.desbloqueada).length}/{framesComStatus.length} molduras
          </span>
        </div>

        {/* Live Preview */}
        <RankBadge allowCustomize={false} />

        {/* Color Themes */}
        <div className="space-y-2">
          <span className="text-xs font-orbitron font-bold uppercase tracking-wider text-slate-300 block">
            Tema de Cores
          </span>
          <div className="flex flex-wrap gap-2">
            {RANK_BADGE_COLORS.map(colorOpt => {
              const selected = corId === colorOpt.id;
              const swatch = colorOpt.hex || corRank;
              return (
                <button
                  key={colorOpt.id}
                  type="button"
                  onClick={() => {
                    atualizarRankBadgeConfig({ corPersonalizada: colorOpt.id });
                    setMensagemStatus(`🎨 Tema "${colorOpt.nome}" aplicado ao RankBadge!`);
                  }}
                  className={`px-3 py-2 min-h-[40px] rounded-xl border text-xs font-orbitron font-bold flex items-center gap-2 transition-all cursor-pointer ${
                    selected
                      ? 'bg-slate-800 border-white text-white shadow-md'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white hover:border-slate-600'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-white/30"
                    style={{ backgroundColor: swatch }}
                  />
                  <span>{colorOpt.nome}</span>
                  {selected && <Check className="w-3 h-3 text-emerald-400" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Level-Unlocked Frames */}
        <div className="space-y-2">
          <span className="text-xs font-orbitron font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            Molduras Visuais por Nível
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {framesComStatus.map(frame => {
              const selected = molduraAtiva.id === frame.id;
              return (
                <button
                  key={frame.id}
                  type="button"
                  disabled={!frame.desbloqueada}
                  onClick={() => {
                    if (frame.desbloqueada) {
                      atualizarRankBadgeConfig({ molduraId: frame.id });
                      setMensagemStatus(`🛡️ Moldura "${frame.nome}" aplicada ao RankBadge!`);
                    }
                  }}
                  className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between gap-1.5 ${
                    !frame.desbloqueada
                      ? 'bg-slate-950/50 border-slate-800/70 opacity-55 cursor-not-allowed'
                      : selected
                      ? 'bg-slate-800/90 border-amber-400 shadow-lg shadow-amber-500/10 cursor-pointer'
                      : 'bg-slate-950/85 border-slate-800 hover:border-slate-600 cursor-pointer'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300">
                      {frame.badgeStyleTag}
                    </span>
                    {frame.desbloqueada ? (
                      selected ? (
                        <Check className="w-3.5 h-3.5 text-amber-400" />
                      ) : (
                        <span className="text-[10px] font-mono text-emerald-400">Aberta</span>
                      )
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-500">
                        <Lock className="w-3 h-3" /> Nv {frame.nivelMinimo}
                      </span>
                    )}
                  </div>
                  <div>
                    <span className="text-xs font-orbitron font-bold text-white block">
                      {frame.nome}
                    </span>
                    <span className="text-[10px] text-slate-400 leading-snug block mt-0.5">
                      {frame.descricao}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Backup & Restore */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
        <h3 className="text-sm font-orbitron text-slate-300 font-bold flex items-center gap-2">
          <Shield className="w-4 h-4 text-cyan-400" /> Backup & Restauração de Dados
        </h3>
        <p className="text-xs text-slate-400 leading-relaxed">
          Exporte seus dados de progresso, cargas e histórico em formato JSON para restaurar em outro dispositivo ou manter seguro.
        </p>
        <p className={`text-[11px] leading-relaxed ${ultimoBackupEm ? 'text-emerald-400/90' : 'text-amber-300/90'}`}>
          {ultimoBackupEm
            ? `Último backup exportado neste dispositivo: ${new Date(ultimoBackupEm).toLocaleString('pt-BR')}.`
            : 'Nenhum backup exportado neste dispositivo ainda. Recomenda-se exportar um backup antes de limpar o navegador ou trocar de aparelho.'}
        </p>

        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 pt-2">
          <button
            onClick={handleExportarDados}
            className="w-full sm:w-auto justify-center px-5 py-2.5 min-h-[44px] bg-slate-800 hover:bg-slate-700 text-white text-xs font-orbitron font-bold rounded-xl border border-slate-700 flex items-center gap-2 transition-all cursor-pointer shadow-lg"
          >
            <Download className="w-4 h-4 text-amber-400" /> EXPORTAR BACKUP TOTAL
          </button>
          <button
            onClick={handleExportarFichaCacador}
            className="w-full sm:w-auto justify-center px-5 py-2.5 min-h-[44px] bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 text-xs font-orbitron font-bold rounded-xl border border-cyan-500/30 flex items-center gap-2 transition-all cursor-pointer shadow-lg"
          >
            <Download className="w-4 h-4 text-cyan-400" /> EXPORTAR FICHA_CACADOR.JSON
          </button>
        </div>

        <div className="pt-4 border-t border-slate-800 space-y-3">
          <label className="text-xs font-orbitron text-slate-400 block">Restaurar / Importar JSON de Backup:</label>
          <textarea
            rows={4}
            value={importJsonInput}
            onChange={e => setImportJsonInput(e.target.value)}
            placeholder="Cole o JSON de backup aqui..."
            className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 sm:p-4 text-white font-mono text-xs focus:outline-none focus:border-cyan-400"
          />
          <button
            onClick={handleImportarDados}
            disabled={!importJsonInput.trim()}
            className="w-full sm:w-auto justify-center px-5 py-2.5 min-h-[44px] bg-cyan-500 hover:bg-cyan-600 disabled:opacity-50 text-slate-950 text-xs font-orbitron font-extrabold rounded-xl flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-cyan-500/20"
          >
            <Upload className="w-4 h-4" /> IMPORTAR & APLICAR BACKUP
          </button>
        </div>
      </div>

      {/* Modelos de Divisão de Treino */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
        <h3 className="text-sm font-orbitron text-slate-300 font-bold flex items-center gap-2">
          <span>🏋️</span> Modelos de Divisão de Treino (Solo Legends)
        </h3>
        <p className="text-xs text-slate-400 leading-relaxed">
          Selecione um modelo de divisão profissional para estruturar instantaneamente os treinos na sua ficha do caçador:
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl flex flex-col justify-between space-y-3">
            <div>
              <span className="text-xs font-orbitron text-amber-400 font-bold">ABC (Push / Pull / Legs)</span>
              <p className="text-[11px] text-slate-400 mt-1">A=Empurrar | B=Puxar | C=Pernas+Core</p>
            </div>
            <button
              onClick={() => {
                aplicarModeloDivisao('ABC');
                setMensagemStatus('✅ Modelo ABC aplicado com sucesso!');
              }}
              className="w-full py-2 bg-amber-400/15 hover:bg-amber-400/25 text-amber-300 text-xs font-orbitron font-bold rounded-lg border border-amber-400/30 transition-all cursor-pointer"
            >
              Aplicar ABC
            </button>
          </div>

          <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl flex flex-col justify-between space-y-3">
            <div>
              <span className="text-xs font-orbitron text-cyan-400 font-bold">ABCD (Hipertrofia)</span>
              <p className="text-[11px] text-slate-400 mt-1">A=Peito/Tríceps | B=Costas/Bíceps | C=Inferior | D=Ombros/Core</p>
            </div>
            <button
              onClick={() => {
                aplicarModeloDivisao('ABCD');
                setMensagemStatus('✅ Modelo ABCD aplicado com sucesso!');
              }}
              className="w-full py-2 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 text-xs font-orbitron font-bold rounded-lg border border-cyan-500/30 transition-all cursor-pointer"
            >
              Aplicar ABCD
            </button>
          </div>

          <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl flex flex-col justify-between space-y-3">
            <div>
              <span className="text-xs font-orbitron text-purple-400 font-bold">UPPER / LOWER</span>
              <p className="text-[11px] text-slate-400 mt-1">A=Superior Completo | B=Inferior + Core</p>
            </div>
            <button
              onClick={() => {
                aplicarModeloDivisao('UPPER');
                setMensagemStatus('✅ Modelo Upper/Lower aplicado com sucesso!');
              }}
              className="w-full py-2 bg-purple-500/15 hover:bg-purple-500/25 text-purple-300 text-xs font-orbitron font-bold rounded-lg border border-purple-500/30 transition-all cursor-pointer"
            >
              Aplicar Upper
            </button>
          </div>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="bg-slate-900 border border-rose-500/30 rounded-2xl p-4 sm:p-6 space-y-4">
        <h3 className="text-sm font-orbitron text-rose-400 font-bold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" /> Zona de Perigo (Reset do Sistema)
        </h3>
        <p className="text-xs text-slate-400 leading-relaxed">
          Apagar todos os dados redefinirá seu caçador para o Nível 1, removendo cargas e histórico de treinos. Esta ação é irreversível.
        </p>

        {!confirmarReset ? (
          <button
            onClick={() => setConfirmarReset(true)}
            className="w-full sm:w-auto px-5 py-2.5 min-h-[44px] bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 text-xs font-orbitron font-bold rounded-xl border border-rose-500/40 transition-all cursor-pointer"
          >
            REDEFINIR TODO O PROGRESSO
          </button>
        ) : (
          <div className="bg-rose-500/10 border border-rose-500/30 p-4 rounded-xl space-y-3">
            <p className="text-xs text-rose-300 font-semibold font-orbitron">
              ⚠️ Tem certeza absoluta? Todo seu XP e histórico serão apagados permanentemente.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => {
                  resetarProgresso();
                  setConfirmarReset(false);
                  setMensagemStatus('🔄 Progresso redefinido com sucesso.');
                  setTimeout(() => window.location.reload(), 1000);
                }}
                className="w-full sm:w-auto px-4 py-2.5 min-h-[42px] bg-rose-500 hover:bg-rose-600 text-slate-950 font-orbitron font-bold text-xs rounded-xl cursor-pointer shadow-lg shadow-rose-500/20"
              >
                SIM, APAGAR TUDO
              </button>
              <button
                onClick={() => setConfirmarReset(false)}
                className="w-full sm:w-auto px-4 py-2.5 min-h-[42px] bg-slate-800 hover:bg-slate-700 text-white font-medium text-xs rounded-xl cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
