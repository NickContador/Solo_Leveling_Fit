import { RankBadgeColorId, RankBadgeConfig, RankBadgeFrameId } from '../types';

export interface RankBadgeColorPreset {
  id: RankBadgeColorId;
  nome: string;
  hex: string | null; // null = dynamic rank color
  descricao: string;
}

export interface RankBadgeFramePreset {
  id: RankBadgeFrameId;
  nome: string;
  nivelMinimo: number;
  descricao: string;
  badgeStyleTag: string;
}

export const RANK_BADGE_COLORS: RankBadgeColorPreset[] = [
  { id: 'rank_auto', nome: 'Cor do Rank', hex: null, descricao: 'Adapta-se ao rank atual' },
  { id: 'amber', nome: 'Ouro Monarca', hex: '#f59e0b', descricao: 'Brilho dourado lendário' },
  { id: 'cyan', nome: 'Ciber Neon', hex: '#22d3ee', descricao: 'Ciano de terminal tático' },
  { id: 'purple', nome: 'Sombra Arcana', hex: '#a855f7', descricao: 'Violeta do exército sombrio' },
  { id: 'emerald', nome: 'Bio-Titã', hex: '#10b981', descricao: 'Verde de sobrecarga pura' },
  { id: 'crimson', nome: 'Fúria Carmesim', hex: '#f43f5e', descricao: 'Rubi de combate extremo' },
];

export const RANK_BADGE_FRAMES: RankBadgeFramePreset[] = [
  {
    id: 'padrao',
    nome: 'Sistema Base',
    nivelMinimo: 1,
    descricao: 'Moldura padrão limpa de caçador.',
    badgeStyleTag: 'LVL 1+',
  },
  {
    id: 'forja_ferro',
    nome: 'Forja de Aço',
    nivelMinimo: 5,
    descricao: 'Cantoneiras chanfradas e borda dupla industrial.',
    badgeStyleTag: 'LVL 5+',
  },
  {
    id: 'cibernetica',
    nome: 'Grade Cibernética',
    nivelMinimo: 10,
    descricao: 'HUD de matriz tática com marcadores neon.',
    badgeStyleTag: 'LVL 10+',
  },
  {
    id: 'monarca_sombrio',
    nome: 'Monarca das Sombras',
    nivelMinimo: 20,
    descricao: 'Aura sombria profunda com runas arcanas nos cantos.',
    badgeStyleTag: 'LVL 20+',
  },
  {
    id: 'soberano_solar',
    nome: 'Soberano Ascendente',
    nivelMinimo: 35,
    descricao: 'Moldura imperial radiante com duplo halo de luz.',
    badgeStyleTag: 'LVL 35+',
  },
];

export function getRankBadgeFrames(nivel: number): Array<RankBadgeFramePreset & { desbloqueada: boolean }> {
  const nivelSeguro = Math.max(1, nivel);
  return RANK_BADGE_FRAMES.map(frame => ({
    ...frame,
    desbloqueada: nivelSeguro >= frame.nivelMinimo,
  }));
}

export function resolveRankBadgeVisual(params: {
  config?: RankBadgeConfig;
  corRank: string;
  nivel: number;
}): {
  corAtiva: string;
  corId: RankBadgeColorId;
  molduraAtiva: RankBadgeFramePreset;
} {
  const corId = params.config?.corPersonalizada || 'rank_auto';
  const colorPreset = RANK_BADGE_COLORS.find(c => c.id === corId);
  const corAtiva = colorPreset?.hex || params.corRank;

  const frames = getRankBadgeFrames(params.nivel);
  const requestedFrame = frames.find(f => f.id === (params.config?.molduraId || 'padrao'));
  const molduraAtiva =
    requestedFrame && requestedFrame.desbloqueada ? requestedFrame : frames[0];

  return {
    corAtiva,
    corId,
    molduraAtiva,
  };
}
