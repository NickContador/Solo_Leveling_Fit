import { auth, db } from './firebase';
import { doc, getDoc, setDoc, serverTimestamp, Timestamp } from 'firebase/firestore';
import { DadosJogador, TimestampServidor } from '../types';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map(provider => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function sanitizarParaFirestore<T>(valor: T): T {
  if (valor === null || valor === undefined) {
    return valor;
  }
  if (Array.isArray(valor)) {
    return valor
      .filter(item => item !== undefined)
      .map(item => sanitizarParaFirestore(item)) as unknown as T;
  }
  if (typeof valor === 'object') {
    if (valor instanceof Date || valor instanceof Timestamp) {
      return valor;
    }
    const limpo: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(valor as Record<string, unknown>)) {
      if (v !== undefined) {
        limpo[k] = sanitizarParaFirestore(v);
      }
    }
    return limpo as T;
  }
  if (typeof valor === 'number' && !Number.isFinite(valor)) {
    return 0 as unknown as T;
  }
  return valor;
}

function truncarTexto(valor: unknown, maxLen: number, fallback = ''): string {
  const s = typeof valor === 'string' ? valor : fallback;
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

function clampNumero(valor: unknown, min: number, max: number, inteiro = false): number {
  const n = typeof valor === 'number' && Number.isFinite(valor) ? valor : min;
  const clamped = Math.min(max, Math.max(min, n));
  return inteiro ? Math.trunc(clamped) : clamped;
}

export function prepararPayloadNuvem(dados: DadosJogador): Record<string, unknown> {
  const bruto = sanitizarParaFirestore(dados) as Record<string, any>;

  const payload: Record<string, unknown> = {
    modoApp: bruto.modoApp === 'classico' ? 'classico' : 'hunter',
    nome: truncarTexto(bruto.nome, 120, 'Caçador Shadow') || 'Caçador Shadow',
    dadosGerais: bruto.dadosGerais && typeof bruto.dadosGerais === 'object' ? bruto.dadosGerais : {},
    nivel: clampNumero(bruto.nivel, 1, 10000, true),
    xp: clampNumero(bruto.xp, 0, 100000000, false),
    forca: clampNumero(bruto.forca, 0, 100000, false),
    resistencia: clampNumero(bruto.resistencia, 0, 100000, false),
    velocidade: clampNumero(bruto.velocidade, 0, 100000, false),
    disciplina: clampNumero(bruto.disciplina, 0, 100000, false),
    vitalidade: clampNumero(bruto.vitalidade, 0, 100000, false),
    hacking: clampNumero(bruto.hacking, 0, 100000, false),
    totalTreinos: clampNumero(bruto.totalTreinos, 0, 1000000, true),
    categoriasTreino: Array.isArray(bruto.categoriasTreino) ? bruto.categoriasTreino.slice(0, 50) : [],
    exerciciosImportados: Array.isArray(bruto.exerciciosImportados) ? bruto.exerciciosImportados.slice(0, 500) : [],
    treinoAtivoId: truncarTexto(bruto.treinoAtivoId, 128, 'treino_a'),
    ultimaSincronizacao: bruto.ultimaSincronizacao ? truncarTexto(bruto.ultimaSincronizacao, 64) : null,
    temAtualizacaoPendente: Boolean(bruto.temAtualizacaoPendente),
    subiuDeNivel: Boolean(bruto.subiuDeNivel),
    urlFichaAcademia: truncarTexto(bruto.urlFichaAcademia, 2048, ''),
    ultimoTextoFicha: truncarTexto(bruto.ultimoTextoFicha, 20000, ''),
    desafiosResolvidos: Array.isArray(bruto.desafiosResolvidos) ? bruto.desafiosResolvidos.slice(0, 200) : [],
    historicoProgresso: Array.isArray(bruto.historicoProgresso) ? bruto.historicoProgresso.slice(-365) : [],
    sessaoAtiva: bruto.sessaoAtiva && typeof bruto.sessaoAtiva === 'object' ? bruto.sessaoAtiva : null,
    sessoesHistorico: Array.isArray(bruto.sessoesHistorico) ? bruto.sessoesHistorico.slice(0, 500) : [],
    rotinas: Array.isArray(bruto.rotinas) ? bruto.rotinas.slice(0, 100) : [],
    catalogoExercicios: Array.isArray(bruto.catalogoExercicios) ? bruto.catalogoExercicios.slice(0, 500) : [],
    medidasCorporais: Array.isArray(bruto.medidasCorporais) ? bruto.medidasCorporais.slice(0, 500) : [],
    recordesPessoais: bruto.recordesPessoais && typeof bruto.recordesPessoais === 'object' ? bruto.recordesPessoais : {},
    restTimer: bruto.restTimer && typeof bruto.restTimer === 'object'
      ? bruto.restTimer
      : { ativo: false, pausado: false, segundosTotais: 90, segundosRestantes: 90, minimizado: false },
    dueloAtivo: bruto.dueloAtivo && typeof bruto.dueloAtivo === 'object' ? bruto.dueloAtivo : null,
    duelosHistorico: Array.isArray(bruto.duelosHistorico) ? bruto.duelosHistorico.slice(0, 200) : [],
    cristaisSombra: clampNumero(bruto.cristaisSombra, 0, 10000000, true),
    pvpDuelosHistorico: Array.isArray(bruto.pvpDuelosHistorico) ? bruto.pvpDuelosHistorico.slice(0, 200) : [],
    shadowQuestsPendentes: Array.isArray(bruto.shadowQuestsPendentes) ? bruto.shadowQuestsPendentes.slice(0, 50) : [],
    shadowSoldiers: Array.isArray(bruto.shadowSoldiers) ? bruto.shadowSoldiers.slice(0, 500) : [],
    extractionPoints: clampNumero(bruto.extractionPoints, 0, 1000000, true),
    ultimoRollShadowExtraction:
      bruto.ultimoRollShadowExtraction && typeof bruto.ultimoRollShadowExtraction === 'object'
        ? bruto.ultimoRollShadowExtraction
        : null,
    sessoesRoladasShadowIds: Array.isArray(bruto.sessoesRoladasShadowIds)
      ? bruto.sessoesRoladasShadowIds.slice(0, 1000)
      : [],
    rankBadgeConfig:
      bruto.rankBadgeConfig && typeof bruto.rankBadgeConfig === 'object'
        ? bruto.rankBadgeConfig
        : { corPersonalizada: 'rank_auto', molduraId: 'padrao' },
    somMutado: Boolean(bruto.somMutado),
    revisao: clampNumero(bruto.revisao, 1, 100000000, true),
  };

  return payload;
}

export function timestampParaMillis(valor: TimestampServidor | undefined): number {
  if (!valor) return 0;
  if (valor instanceof Timestamp) return valor.toMillis();
  if (typeof valor === 'object' && valor !== null && 'toMillis' in valor && typeof (valor as any).toMillis === 'function') {
    return (valor as any).toMillis();
  }
  if (valor instanceof Date) return valor.getTime();
  if (typeof valor === 'string') {
    const parsed = Date.parse(valor);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

export const buscarDadosNuvem = async (uid: string): Promise<DadosJogador | null> => {
  const docPath = `usuarios/${uid}`;
  try {
    const ref = doc(db, 'usuarios', uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    return snap.data() as DadosJogador;
  } catch (err) {
    const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
    if (msg.includes('offline') || msg.includes('unavailable') || msg.includes('network')) {
      return null;
    }
    handleFirestoreError(err, OperationType.GET, docPath);
  }
};

export const salvarNuvem = async (uid: string, dados: DadosJogador): Promise<void> => {
  const docPath = `usuarios/${uid}`;
  try {
    const ref = doc(db, 'usuarios', uid);
    const payload = prepararPayloadNuvem(dados);

    await setDoc(
      ref,
      {
        ...payload,
        ultimaAtualizacaoServidor: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, docPath);
  }
};

export const resolverConflito = (local: DadosJogador, nuvem: DadosJogador): DadosJogador => {
  const revLocal = local.revisao ?? 0;
  const revNuvem = nuvem.revisao ?? 0;

  if (revLocal > revNuvem) {
    return local;
  }
  if (revNuvem > revLocal) {
    return nuvem;
  }

  const msNuvem = timestampParaMillis(nuvem.ultimaAtualizacaoServidor);
  const msLocal = (local as any).ultimaAtualizacao ? Date.parse((local as any).ultimaAtualizacao) : 0;
  const localValido = Number.isNaN(msLocal) ? 0 : msLocal;

  return localValido > msNuvem ? local : nuvem;
};
