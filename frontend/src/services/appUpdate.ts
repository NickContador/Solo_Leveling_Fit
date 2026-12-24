import { salvarLocal } from './persistenciaService';
import { DENSITY_PREFERENCE_KEY, isDensityPreference, writeDensityPreference } from '../config/screenProfiles';

export const CURRENT_SCHEMA_VERSION = 4;
export const ESTADO_EXTERNO_EVENT = 'solo-legends:estado-externo';
export const APP_ATUALIZADO_EVENT = 'solo-legends:app-atualizado';

const CHAVE_V3 = 'solo_legends_jogador_v3';
const CHAVE_V2 = 'solo_legends_jogador_v2';
const CHAVE_V1 = 'solo_legends_jogador_v1';

export interface MigracaoResultado {
  migrado: boolean;
  versaoAnterior: number;
  versaoAtual: number;
}

type EstadoPersistido = Record<string, any>;

function lerJson(chave: string): EstadoPersistido | null {
  try {
    const raw = window.localStorage.getItem(chave);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

/** Persiste a preferência padrão apenas quando não há uma escolha válida do usuário. */
function garantirPreferenciaLayout() {
  try {
    if (!isDensityPreference(window.localStorage.getItem(DENSITY_PREFERENCE_KEY))) {
      writeDensityPreference('auto');
    }
  } catch {
    // Armazenamento indisponível
  }
}

/**
 * Atualiza o estado salvo pelo usuário para o formato da versão atual,
 * preservando progresso, preferências e chaves legadas. Nunca apaga dados.
 * Executado a cada abertura e sempre que um novo service worker assume.
 */
export function migrarDadosDoUsuario(): MigracaoResultado {
  if (typeof window === 'undefined') {
    return { migrado: false, versaoAnterior: CURRENT_SCHEMA_VERSION, versaoAtual: CURRENT_SCHEMA_VERSION };
  }

  let estado = lerJson(CHAVE_V3);
  const versaoAnterior = typeof estado?.schemaVersion === 'number'
    ? estado.schemaVersion
    : estado
      ? 3
      : lerJson(CHAVE_V2)
        ? 2
        : lerJson(CHAVE_V1)
          ? 1
          : 0;

  if (!estado) {
    const legado = lerJson(CHAVE_V2) ?? lerJson(CHAVE_V1);
    if (legado) estado = { ...legado };
  }

  if (!estado) {
    garantirPreferenciaLayout();
    return { migrado: false, versaoAnterior, versaoAtual: CURRENT_SCHEMA_VERSION };
  }

  const antes = JSON.stringify(estado);
  const atualizado: EstadoPersistido = { ...estado };

  // Campos introduzidos em versões anteriores: preenche apenas o que está ausente
  if (!Array.isArray(atualizado.sessoesHistorico)) atualizado.sessoesHistorico = [];
  if (!Array.isArray(atualizado.rotinas) || atualizado.rotinas.length === 0) atualizado.rotinas = [];
  if (!Array.isArray(atualizado.catalogoExercicios) || atualizado.catalogoExercicios.length === 0) atualizado.catalogoExercicios = [];
  if (!Array.isArray(atualizado.medidasCorporais)) atualizado.medidasCorporais = [];
  if (!Array.isArray(atualizado.categoriasTreino)) atualizado.categoriasTreino = [];
  if (!Array.isArray(atualizado.exerciciosImportados)) atualizado.exerciciosImportados = [];
  if (!Array.isArray(atualizado.desafiosResolvidos)) atualizado.desafiosResolvidos = [];
  if (!Array.isArray(atualizado.duelosHistorico)) atualizado.duelosHistorico = [];
  if (!Array.isArray(atualizado.pvpDuelosHistorico)) atualizado.pvpDuelosHistorico = [];
  if (!Array.isArray(atualizado.shadowQuestsPendentes)) atualizado.shadowQuestsPendentes = [];
  if (!Array.isArray(atualizado.shadowSoldiers)) atualizado.shadowSoldiers = [];
  if (!Array.isArray(atualizado.sessoesRoladasShadowIds)) atualizado.sessoesRoladasShadowIds = [];
  if (!atualizado.recordesPessoais || typeof atualizado.recordesPessoais !== 'object') atualizado.recordesPessoais = {};
  if (!atualizado.dadosGerais || typeof atualizado.dadosGerais !== 'object') atualizado.dadosGerais = {};
  if (!atualizado.rankBadgeConfig || typeof atualizado.rankBadgeConfig !== 'object') {
    atualizado.rankBadgeConfig = { corPersonalizada: 'rank_auto', molduraId: 'padrao' };
  }
  if (!atualizado.restTimer || typeof atualizado.restTimer !== 'object') {
    atualizado.restTimer = {
      ativo: false,
      pausado: false,
      segundosTotais: 90,
      segundosRestantes: 90,
      minimizado: false,
    };
  }
  if (typeof atualizado.revisao !== 'number') atualizado.revisao = 1;
  if (typeof atualizado.somMutado !== 'boolean') atualizado.somMutado = false;
  if (typeof atualizado.nivel !== 'number') atualizado.nivel = 1;
  if (typeof atualizado.xp !== 'number') atualizado.xp = 0;
  if (typeof atualizado.totalTreinos !== 'number') atualizado.totalTreinos = 0;

  // Versão atual do esquema e do layout adaptativo
  atualizado.schemaVersion = CURRENT_SCHEMA_VERSION;
  atualizado.layoutVersion = 'adaptive-1';

  garantirPreferenciaLayout();

  const migrado = JSON.stringify(atualizado) !== antes;
  if (migrado) {
    salvarLocal(atualizado);
  }

  return { migrado, versaoAnterior, versaoAtual: CURRENT_SCHEMA_VERSION };
}

let flushEstado: (() => void) | null = null;

/** Registra uma função para gravar o estado em memória antes de recarregar/trocar de aba. */
export function registrarFlushEstado(fn: () => void): () => void {
  flushEstado = fn;
  return () => {
    if (flushEstado === fn) flushEstado = null;
  };
}

function notificarAtualizacao(tipo: string) {
  try {
    window.dispatchEvent(new CustomEvent(tipo));
  } catch {
    // ambiente sem CustomEvent
  }
}

/**
 * Mantém o que o usuário já está usando sempre atualizado:
 * - migra o estado salvo a cada inicialização;
 * - grava o estado em memória antes de sair ou quando o PWA atualiza;
 * - propaga mudanças entre abas abertas;
 * - revalida a migração quando um novo service worker assume o controle.
 */
export function registrarAtualizacoesAutomaticas(): () => void {
  migrarDadosDoUsuario();

  const aoArmazenar = (event: StorageEvent) => {
    if (!event.key) return;
    if (
      event.key === CHAVE_V3 ||
      event.key === DENSITY_PREFERENCE_KEY ||
      event.key.startsWith('ascend-fit-')
    ) {
      notificarAtualizacao(ESTADO_EXTERNO_EVENT);
    }
  };

  const aoOcultar = () => {
    if (document.visibilityState === 'hidden') flushEstado?.();
  };
  const aoSair = () => flushEstado?.();

  const sw = typeof navigator !== 'undefined' ? navigator.serviceWorker : undefined;
  const aoTrocarControlador = () => {
    // O estado em memória já foi gravado ao sair/ocultar; aqui apenas revalida
    // a migração do dado persistido para não sobrescrever a versão nova com a antiga.
    migrarDadosDoUsuario();
    notificarAtualizacao(APP_ATUALIZADO_EVENT);
  };

  window.addEventListener('storage', aoArmazenar);
  window.addEventListener('pagehide', aoSair);
  document.addEventListener('visibilitychange', aoOcultar);
  sw?.addEventListener?.('controllerchange', aoTrocarControlador);

  return () => {
    window.removeEventListener('storage', aoArmazenar);
    window.removeEventListener('pagehide', aoSair);
    document.removeEventListener('visibilitychange', aoOcultar);
    sw?.removeEventListener?.('controllerchange', aoTrocarControlador);
  };
}
