import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  const store = new Map<string, string>();
  const listeners = new Map<string, Set<(...args: any[]) => void>>();
  const add = (type: string, fn: (...args: any[]) => void) => {
    if (!listeners.has(type)) listeners.set(type, new Set());
    listeners.get(type)!.add(fn);
  };
  const remove = (type: string, fn: (...args: any[]) => void) => {
    listeners.get(type)?.delete(fn);
  };
  const emit = (event: any) => {
    const type = typeof event === 'string' ? event : event?.type;
    listeners.get(type)?.forEach(fn => fn(event));
  };
  const emitDirect = (type: string, event?: any) => {
    listeners.get(type)?.forEach(fn => fn(event));
  };

  const fakeWindow: any = globalThis;
  fakeWindow.localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, String(v)); },
    removeItem: (k: string) => { store.delete(k); },
    clear: () => { store.clear(); },
    key: (i: number) => [...store.keys()][i] ?? null,
    get length() { return store.size; },
  };
  fakeWindow.addEventListener = add;
  fakeWindow.removeEventListener = remove;
  fakeWindow.dispatchEvent = emit;
  fakeWindow.dispatchEventDirect = emitDirect;
  fakeWindow.window = fakeWindow;
  fakeWindow.document = {
    visibilityState: 'visible',
    addEventListener: add,
    removeEventListener: remove,
    dispatchEvent: emit,
  };
  fakeWindow.CustomEvent = class CustomEvent<T> {
    type: string;
    detail: T;
    constructor(type: string, init?: { detail?: T }) {
      this.type = type;
      this.detail = init?.detail as T;
    }
  };
});

import {
  APP_ATUALIZADO_EVENT,
  CURRENT_SCHEMA_VERSION,
  ESTADO_EXTERNO_EVENT,
  migrarDadosDoUsuario,
  registrarAtualizacoesAutomaticas,
  registrarFlushEstado,
} from './appUpdate';
import { DENSITY_PREFERENCE_KEY } from '../config/screenProfiles';

describe('atualização automática dos dados em uso', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('migra estado legado v2 preservando progresso e marcando a versão atual', () => {
    localStorage.setItem(
      'solo_legends_jogador_v2',
      JSON.stringify({ nivel: 6, xp: 90, totalTreinos: 11, nome: 'Caçador Antigo' })
    );

    const resultado = migrarDadosDoUsuario();
    const salvo = JSON.parse(localStorage.getItem('solo_legends_jogador_v3')!);

    expect(resultado.migrado).toBe(true);
    expect(resultado.versaoAnterior).toBe(2);
    expect(resultado.versaoAtual).toBe(CURRENT_SCHEMA_VERSION);
    expect(salvo.nivel).toBe(6);
    expect(salvo.xp).toBe(90);
    expect(salvo.totalTreinos).toBe(11);
    expect(salvo.nome).toBe('Caçador Antigo');
    expect(salvo.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(salvo.layoutVersion).toBe('adaptive-1');
    expect(Array.isArray(salvo.sessoesHistorico)).toBe(true);
    expect(localStorage.getItem(DENSITY_PREFERENCE_KEY)).toBe('auto');
  });

  it('completa campos novos sem sobrescrever dados nem preferência do usuário', () => {
    localStorage.setItem(DENSITY_PREFERENCE_KEY, 'compact');
    localStorage.setItem(
      'solo_legends_jogador_v3',
      JSON.stringify({ nivel: 9, schemaVersion: 3, customFieldPreservado: 'mantido', somMutado: true })
    );

    const resultado = migrarDadosDoUsuario();
    const salvo = JSON.parse(localStorage.getItem('solo_legends_jogador_v3')!);

    expect(resultado.versaoAnterior).toBe(3);
    expect(salvo.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(salvo.customFieldPreservado).toBe('mantido');
    expect(salvo.nivel).toBe(9);
    expect(salvo.somMutado).toBe(true);
    expect(salvo.restTimer.minimizado).toBe(false);
    expect(localStorage.getItem(DENSITY_PREFERENCE_KEY)).toBe('compact');
  });

  it('não reescreve localStorage quando o estado já está na versão atual', () => {
    localStorage.setItem('solo_legends_jogador_v3', JSON.stringify({
      nivel: 1,
      xp: 0,
      totalTreinos: 0,
      revisao: 1,
      somMutado: false,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      layoutVersion: 'adaptive-1',
      sessoesHistorico: [],
      rotinas: [],
      catalogoExercicios: [],
      medidasCorporais: [],
      categoriasTreino: [],
      exerciciosImportados: [],
      desafiosResolvidos: [],
      duelosHistorico: [],
      pvpDuelosHistorico: [],
      shadowQuestsPendentes: [],
      shadowSoldiers: [],
      sessoesRoladasShadowIds: [],
      recordesPessoais: {},
      dadosGerais: {},
      rankBadgeConfig: { corPersonalizada: 'rank_auto', molduraId: 'padrao' },
      restTimer: { ativo: false, pausado: false, segundosTotais: 90, segundosRestantes: 90, minimizado: false },
    }));
    const spy = vi.spyOn(localStorage, 'setItem');

    const resultado = migrarDadosDoUsuario();
    expect(resultado.migrado).toBe(false);
    expect(spy).not.toHaveBeenCalledWith('solo_legends_jogador_v3', expect.anything());
    expect(localStorage.getItem(DENSITY_PREFERENCE_KEY)).toBe('auto');
    spy.mockRestore();
  });

  it('propaga atualizações entre abas, ao trocar de service worker e ao sair', () => {
    const swListeners = new Map<string, () => void>();
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        addEventListener: (type: string, fn: () => void) => swListeners.set(type, fn),
        removeEventListener: (type: string) => swListeners.delete(type),
      },
    });

    const flush = vi.fn();
    const removerFlush = registrarFlushEstado(flush);
    const limpar = registrarAtualizacoesAutomaticas();
    const eventos: string[] = [];
    window.addEventListener(ESTADO_EXTERNO_EVENT, () => eventos.push('externo'));
    window.addEventListener(APP_ATUALIZADO_EVENT, () => eventos.push('atualizado'));

    (window.dispatchEvent as any)({ type: 'storage', key: 'solo_legends_jogador_v3' });
    swListeners.get('controllerchange')?.();
    (window.dispatchEvent as any)({ type: 'pagehide' });
    (document as any).visibilityState = 'hidden';
    (document.dispatchEvent as any)({ type: 'visibilitychange' });

    expect(eventos).toEqual(['externo', 'atualizado']);
    expect(flush).toHaveBeenCalledTimes(2);

    limpar();
    removerFlush();
  });
});
