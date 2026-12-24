import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  const store = new Map<string, string>();
  (globalThis as any).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, String(v)); },
    removeItem: (k: string) => { store.delete(k); },
    clear: () => { store.clear(); },
    key: (i: number) => [...store.keys()][i] ?? null,
    get length() { return store.size; },
  };
});

import { adaptCoreToJogador, applyJogadorToCore, exportarBackupUnificado, importarBackupUnificado, readAscendCore } from './ascendBridge';
import { useFitnessStore } from '../ascend-core/fitness/store';
import { useGamificationStore } from '../ascend-core/gamification/store';
import type { JogadorState } from '../types';

const baseJogador: JogadorState = {
  modoApp: 'hunter',
  nome: 'Caçador Shadow',
  dadosGerais: { nome: 'Caçador', idade: '25', nivel: 'intermediario', objetivo: 'Força', data_inicio: '2026-01-01' },
  nivel: 1,
  xp: 0,
  forca: 10,
  resistencia: 10,
  velocidade: 10,
  disciplina: 10,
  vitalidade: 10,
  hacking: 10,
  totalTreinos: 0,
  categoriasTreino: [],
  exerciciosImportados: [],
  treinoAtivoId: 'a',
  ultimaSincronizacao: null,
  temAtualizacaoPendente: false,
  subiuDeNivel: false,
  urlFichaAcademia: '',
  ultimoTextoFicha: '',
  desafiosResolvidos: [],
  sessaoAtiva: null,
  sessoesHistorico: [],
  rotinas: [],
  catalogoExercicios: [],
  medidasCorporais: [],
  recordesPessoais: {},
  restTimer: { ativo: false, pausado: false, segundosTotais: 90, segundosRestantes: 90, minimizado: false },
  dueloAtivo: null,
  duelosHistorico: [],
  cristaisSombra: 0,
  pvpDuelosHistorico: [],
  shadowQuestsPendentes: [],
  shadowSoldiers: [],
  extractionPoints: 0,
  ultimoRollShadowExtraction: null,
  sessoesRoladasShadowIds: [],
  rankBadgeConfig: { corPersonalizada: 'rank_auto', molduraId: 'padrao' },
  somMutado: false,
  revisao: 1,
  ultimaAtualizacaoServidor: null,
};

beforeEach(() => {
  localStorage.clear();
  useGamificationStore.setState(s => ({ ...s, stats: { ...s.stats, level: 1, xp: 0, totalXP: 0, totalWorkouts: 0 } }));
  useFitnessStore.setState(s => ({ ...s, workouts: [], active: null, customExercises: [], routines: [] }));
});

describe('ponte de dados Ascend Fit <-> Solo Legends', () => {
  it('não replica a sessão demo (sessao_prev_1) para o núcleo Ascend Fit', () => {
    const jogador: JogadorState = {
      ...baseJogador,
      // ascendFit presente => ponte considera o estado conectado e espelha sessões
      ascendFit: { customExercises: [] } as any,
      sessoesRoladasShadowIds: ['sessao_prev_1'],
      sessoesHistorico: [
        {
          id: 'sessao_prev_1',
          dataInicio: '2026-01-01T10:00:00.000Z',
          dataFim: '2026-01-01T11:00:00.000Z',
          duracaoSegundos: 3600,
          nome: 'Demo',
          modo: 'hunter',
          exercicios: [],
          volumeTotalKg: 100,
          xpGanho: 1,
          finalizado: true,
        } as any,
        {
          id: 'sessao_real_1',
          dataInicio: '2026-01-02T10:00:00.000Z',
          dataFim: '2026-01-02T11:00:00.000Z',
          duracaoSegundos: 3600,
          nome: 'Real',
          modo: 'hunter',
          exercicios: [],
          volumeTotalKg: 200,
          xpGanho: 10,
          finalizado: true,
        } as any,
      ],
    };

    applyJogadorToCore(jogador);
    const fitness = useFitnessStore.getState();
    const ids = fitness.workouts.map(w => w.id);
    expect(ids).not.toContain('sessao_prev_1');
    expect(ids).toContain('sessao_real_1');
  });

  it('adapta nível, XP, treinos e rotinas do repositório para o estado do AI Studio', () => {
    useGamificationStore.setState(s => ({
      ...s,
      stats: { ...s.stats, level: 7, xp: 120, totalXP: 1620, strength: 24, totalWorkouts: 4 },
    }));
    useFitnessStore.setState(s => ({
      ...s,
      workouts: [{
        id: 'w1',
        name: 'Treino A',
        routineId: 'rotina_a',
        startedAt: Date.parse('2026-12-01T10:00:00Z'),
        finishedAt: Date.parse('2026-12-01T10:45:00Z'),
        durationMin: 45,
        totalVolumeKg: 1200,
        entries: [{
          exerciseId: 'supino-reto-barra',
          name: 'Supino reto com barra',
          group: 'Peito',
          mode: 'reps',
          target: { sets: 1, reps: 8, weight: 80 },
          sets: [{ id: 's1', done: true, w: 80, r: 8 }],
        }],
      }],
    }));

    const core = readAscendCore();
    const adaptado = adaptCoreToJogador(core, baseJogador);

    expect(adaptado.nivel).toBe(7);
    expect(adaptado.xp).toBe(120);
    expect(adaptado.totalTreinos).toBe(4);
    expect(adaptado.sessoesHistorico).toHaveLength(1);
    expect(adaptado.ascendFit).toBeDefined();
    expect(adaptado.recordesPessoais['asc_supino-reto-barra']?.cargaMaxKg).toBe(80);
    expect(adaptado.rotinas.length).toBeGreaterThan(0);
  });

  it('espelha o progresso do design AI Studio de volta nas chaves ascend-fit-*', () => {
    const core = readAscendCore();
    const jogador: JogadorState = {
      ...baseJogador,
      nivel: 9,
      xp: 40,
      forca: 30,
      totalTreinos: 2,
      ascendFit: core,
      sessoesHistorico: [{
        id: 'sessao_nova',
        nome: 'Sessão nova',
        dataInicio: '2026-12-20T10:00:00Z',
        dataFim: '2026-12-20T10:30:00Z',
        tempoTotalSegundos: 1800,
        finalizado: true,
        volumeTotalKg: 600,
        totalSeries: 1,
        totalReps: 10,
        prsBatidos: [],
        exercicios: [{
          id: 'ex1',
          exercicioId: 'asc_supino-reto-barra',
          nome: 'Supino reto com barra',
          grupoMuscular: 'Peito',
          descansoPadraoSegundos: 90,
          series: [{ id: 'st1', numero: 1, tipo: 'normal', cargaKg: 60, repeticoes: 10, concluida: true }],
        }],
      }],
    };

    applyJogadorToCore(jogador);

    expect(localStorage.getItem('ascend-fit-gamification:v2:guest')).toContain('"level":9');
    expect(localStorage.getItem('ascend-fit-fitness:v1:guest')).toContain('Sessão nova');
  });

  it('exporta e importa backup unificado nos dois formatos', () => {
    const jogador: JogadorState = { ...baseJogador, nivel: 4, xp: 55, ascendFit: readAscendCore() };
    const backup = exportarBackupUnificado(jogador);
    const parsed = JSON.parse(backup);

    expect(parsed.version).toBe(3);
    expect(parsed.kind).toBe('ascend-fit-backup');
    expect(parsed.soloLegends.nivel).toBe(4);

    const restaurado = importarBackupUnificado(backup, baseJogador);
    expect(restaurado.ok).toBe(true);
    expect(restaurado.state?.nivel).toBe(4);

    const soloLegends = JSON.stringify({ ...baseJogador, nivel: 6, xp: 10 });
    const restauradoSL = importarBackupUnificado(soloLegends, baseJogador);
    expect(restauradoSL.ok).toBe(true);
    expect(restauradoSL.state?.nivel).toBe(6);
  });
});
