import { describe, it, expect } from 'vitest';
import {
  timestampParaMillis,
  resolverConflito,
  sanitizarParaFirestore,
  prepararPayloadNuvem,
} from '../services/syncService';
import { Timestamp } from 'firebase/firestore';
import { DadosJogador } from '../types';

const jogadorBaseTest: DadosJogador = {
  modoApp: 'hunter',
  nome: 'Caçador Teste',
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
  revisao: 1,
  ultimaAtualizacaoServidor: null,
};

describe('syncService and conflict resolution', () => {
  it('converts various timestamp formats into milliseconds accurately', () => {
    expect(timestampParaMillis(null)).toBe(0);
    expect(timestampParaMillis(undefined)).toBe(0);

    const date = new Date('2026-10-15T10:00:00.000Z');
    expect(timestampParaMillis(date)).toBe(date.getTime());

    const isoStr = '2026-10-15T10:00:00.000Z';
    expect(timestampParaMillis(isoStr)).toBe(Date.parse(isoStr));

    const ts = Timestamp.fromMillis(1_700_000_000_000);
    expect(timestampParaMillis(ts)).toBe(1_700_000_000_000);
  });

  it('resolves conflicts prioritizing higher revision number', () => {
    const local: DadosJogador = {
      ...jogadorBaseTest,
      revisao: 5,
      xp: 1200,
    };
    const nuvem: DadosJogador = {
      ...jogadorBaseTest,
      revisao: 3,
      xp: 400,
    };

    const vencedor = resolverConflito(local, nuvem);
    expect(vencedor.revisao).toBe(5);
    expect(vencedor.xp).toBe(1200);

    const vencedorNu = resolverConflito(nuvem, local);
    expect(vencedorNu.revisao).toBe(5);
    expect(vencedorNu.xp).toBe(1200);
  });

  it('resolves conflicts on revision tie by comparing real server timestamp vs local update time', () => {
    const localMaisRecente: DadosJogador = {
      ...jogadorBaseTest,
      revisao: 2,
      ultimaAtualizacao: '2026-12-09T18:00:00.000Z',
      xp: 800,
    } as any;
    const nuvemMaisAntiga: DadosJogador = {
      ...jogadorBaseTest,
      revisao: 2,
      ultimaAtualizacaoServidor: Timestamp.fromMillis(1_000_000_000_000),
      xp: 200,
    };

    const vencedor = resolverConflito(localMaisRecente, nuvemMaisAntiga);
    expect(vencedor.xp).toBe(800);
  });

  it('strips nested undefined fields and ghost keys before Firestore writes', () => {
    const sujo: any = {
      ...jogadorBaseTest,
      campoFantasmaLegado: 'nao_permitido',
      ultimaAtualizacao: '2026-12-10T00:00:00.000Z',
      nivel: 4.8,
      cristaisSombra: -5,
      sessaoAtiva: {
        id: 's1',
        nome: 'Push',
        rotinaId: undefined,
        tempoTotalSegundos: 600,
        exercicios: [
          {
            id: 'e1',
            exercicioId: 'supino',
            nome: 'Supino',
            grupoMuscular: 'Peito',
            descansoPadraoSegundos: 90,
            observacoes: undefined,
            series: [
              { id: 'st1', numero: 1, tipo: 'normal', cargaKg: 80, repeticoes: 8, rpe: undefined, concluida: true },
              undefined,
            ],
          },
        ],
        finalizado: false,
        volumeTotalKg: 640,
        totalSeries: 1,
        totalReps: 8,
        prsBatidos: [],
      },
    };

    const limpo = sanitizarParaFirestore(sujo);
    expect('rotinaId' in limpo.sessaoAtiva).toBe(false);
    expect(limpo.sessaoAtiva.exercicios[0].series).toHaveLength(1);
    expect('rpe' in limpo.sessaoAtiva.exercicios[0].series[0]).toBe(false);

    const payload = prepararPayloadNuvem(sujo);
    expect('campoFantasmaLegado' in payload).toBe(false);
    expect('ultimaAtualizacao' in payload).toBe(false);
    expect(payload.nivel).toBe(4);
    expect(payload.cristaisSombra).toBe(0);
    expect((payload.sessaoAtiva as any).rotinaId).toBeUndefined();
  });
});
