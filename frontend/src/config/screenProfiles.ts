import { resolveResponsiveLayout, type LayoutDensity } from '../hooks/useResponsiveLayout';

export type ScreenFormat = 'phone' | 'tablet' | 'desktop' | 'wide';
export type ScreenOrientation = 'portrait' | 'landscape';
export type DensityPreference = 'auto' | LayoutDensity;
export type NavMode = 'bottom' | 'top-scroll' | 'top-full';
export type HelpMode = 'accordion' | 'callout';
export type ModalMode = 'sheet' | 'dialog';

export interface ScreenProfileInput {
  width: number;
  height?: number;
  isTouch?: boolean;
  isStandalone?: boolean;
  density?: DensityPreference;
}

export interface ScreenProfile {
  width: number;
  height: number;
  format: ScreenFormat;
  orientation: ScreenOrientation;
  isShortViewport: boolean;
  isTouch: boolean;
  isStandalone: boolean;
  density: LayoutDensity;
  densityPreference: DensityPreference;
  navMode: NavMode;
  helpMode: HelpMode;
  modalMode: ModalMode;
  columns: {
    cards: 1 | 2 | 3 | 4;
    stats: 2 | 3 | 4 | 6;
    charts: 1 | 2;
  };
  touchTarget: string;
  bottomSafePadding: string;
  topSafePadding: string;
}

export interface ScreenGuide {
  title: string;
  summary: string;
  steps: string[];
  action?: { label: string; path: string };
}

export const DENSITY_PREFERENCE_KEY = 'solo_legends_preferencia_layout';

export function isDensityPreference(value: unknown): value is DensityPreference {
  return value === 'auto' || value === 'compact' || value === 'comfortable' || value === 'spacious';
}

export function readDensityPreference(): DensityPreference {
  if (typeof window === 'undefined') return 'auto';
  try {
    const raw = window.localStorage.getItem(DENSITY_PREFERENCE_KEY);
    return isDensityPreference(raw) ? raw : 'auto';
  } catch {
    return 'auto';
  }
}

export function writeDensityPreference(preference: DensityPreference): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DENSITY_PREFERENCE_KEY, preference);
  } catch {
    // Armazenamento indisponível (modo privado): mantém o perfil automático.
  }
}

export function resolveScreenProfile(input: ScreenProfileInput): ScreenProfile {
  const width = Number.isFinite(input.width) && input.width > 0 ? Math.round(input.width) : 1280;
  const height = Number.isFinite(input.height) && input.height > 0 ? Math.round(input.height) : 800;
  const isTouch = input.isTouch ?? (typeof window !== 'undefined' && 'ontouchstart' in window);
  const isStandalone = input.isStandalone ?? false;
  const densityPreference: DensityPreference = isDensityPreference(input.density)
    ? input.density
    : 'auto';

  const format: ScreenFormat =
    width < 640 ? 'phone' : width < 1024 ? 'tablet' : width < 1536 ? 'desktop' : 'wide';
  const orientation: ScreenOrientation = height >= width ? 'portrait' : 'landscape';
  const isShortViewport = height < 620 || (format === 'phone' && orientation === 'landscape');

  const responsive = resolveResponsiveLayout(width);
  const density: LayoutDensity =
    densityPreference !== 'auto'
      ? densityPreference
      : isShortViewport
        ? 'compact'
        : responsive.density;

  const navMode: NavMode =
    width < 640 ? 'bottom' : width < 1024 ? 'top-scroll' : 'top-full';
  const helpMode: HelpMode = width < 640 ? 'accordion' : 'callout';
  const modalMode: ModalMode = width < 768 ? 'sheet' : 'dialog';

  const columns: ScreenProfile['columns'] = {
    cards: width < 640 ? 1 : width < 1024 ? 2 : width < 1536 ? 3 : 4,
    stats: width < 400 ? 2 : width < 768 ? 3 : width < 1536 ? 4 : 6,
    charts: width < 1024 ? 1 : 2,
  };

  return {
    width,
    height,
    format,
    orientation,
    isShortViewport,
    isTouch,
    isStandalone,
    density,
    densityPreference,
    navMode,
    helpMode,
    modalMode,
    columns,
    touchTarget: density === 'compact' || isTouch ? 'min-h-[44px]' : 'min-h-[40px]',
    bottomSafePadding:
      navMode === 'bottom'
        ? 'pb-[calc(6.5rem+env(safe-area-inset-bottom))]'
        : 'pb-8',
    topSafePadding: isStandalone ? 'pt-[env(safe-area-inset-top)]' : '',
  };
}

/**
 * Orientações contextuais por tela. O mesmo conteúdo é apresentado de forma
 * compacta em celulares (acordeão) e como cartão explicativo em tablets/desktop.
 */
export const SCREEN_GUIDES: Record<string, ScreenGuide> = {
  painel: {
    title: 'Painel do Caçador',
    summary: 'Veja seu rank, atributos, XP e atalhos para começar um treino.',
    steps: [
      'Toque em “Iniciar Treino” para abrir o logger ao vivo.',
      'Use os cartões de Rotinas, Exercícios, 1RM e Medidas para planejar a sessão.',
      'O mini-gráfico mostra os últimos dias de volume levantado.',
    ],
    action: { label: 'Abrir treino', path: '/treinos' },
  },
  treinos: {
    title: 'Treinos & Sessão Ao Vivo',
    summary: 'Inicie uma sessão e registre carga, repetições e descanso série a série.',
    steps: [
      'Escolha uma rotina ou inicie um Treino Livre.',
      'Toque em “Concluir série” para ganhar XP e atualizar seus recordes.',
      'O cronômetro de descanso pode ficar minimizado enquanto você treina.',
    ],
    action: { label: 'Ver rotinas', path: '/rotinas' },
  },
  rotinas: {
    title: 'Rotinas & Divisões',
    summary: 'Monte suas divisões (PPL, ABCD, Upper/Lower) ou personalize exercícios.',
    steps: [
      'Aplique um modelo pronto para começar rapidamente.',
      'Adicione ou remova exercícios de cada dia de treino.',
      'Inicie a sessão diretamente da rotina escolhida.',
    ],
    action: { label: 'Biblioteca', path: '/exercicios' },
  },
  exercicios: {
    title: 'Biblioteca de Exercícios',
    summary: 'Encontre exercícios por nome ou grupo muscular e crie os seus.',
    steps: [
      'Use a busca e os filtros de grupo muscular.',
      'Cadastre exercícios personalizados com a carga que usa na academia.',
      'Os exercícios aparecem automaticamente ao montar a ficha.',
    ],
  },
  '1rm': {
    title: 'Calculadora de 1RM',
    summary: 'Estime sua carga máxima e as zonas de treino a partir de uma série.',
    steps: [
      'Informe carga e repetições concluídas.',
      'Confira a estimativa de 1RM nas fórmulas disponíveis.',
      'Use as porcentagens para escolher a carga da próxima sessão.',
    ],
  },
  medidas: {
    title: 'Medidas Corporais',
    summary: 'Acompanhe peso, percentual de gordura e circunferências ao longo do tempo.',
    steps: [
      'Registre uma nova medição sempre no mesmo horário do dia.',
      'Compare a evolução no gráfico histórico.',
      'Os dados ficam salvos no aparelho mesmo sem internet.',
    ],
  },
  evolucao: {
    title: 'Evolução & Gráficos',
    summary: 'Visualize volume, treinos concluídos, XP e consistência semanal.',
    steps: [
      'Alterne o período para comparar semanas ou meses.',
      'Toque nos pontos do gráfico para ver os detalhes da sessão.',
      'No celular, gire o aparelho para ampliar o gráfico.',
    ],
  },
  duelos: {
    title: 'Duelos de Rank',
    summary: 'Enfrente sombras e suba no ranking semanal com volume e constância.',
    steps: [
      'Finalize treinos para acumular pontos no ranking.',
      'Desafie um Shadow Ghost compatível com o seu rank.',
      'Acompanhe o histórico de vitórias e recompensas.',
    ],
  },
  bestiario: {
    title: 'Bestiário do Caçador',
    summary: 'Explore desafios, abbreviações e o código dos portais de treino.',
    steps: [
      'Consulte os Protocolos e o bestiário de sombras.',
      'Complete missões para liberar recompensas de XP.',
      'Use os atalhos para voltar ao treino rapidamente.',
    ],
  },
  seguranca: {
    title: 'CTF & Bounties',
    summary: 'Resolva desafios de cibersegurança e ganhe cristais de sombra.',
    steps: [
      'Escolha um bounty conforme o seu nível.',
      'Leia o enunciado e envie a flag ou resposta.',
      'Os cristais acumulados aparecem no Painel.',
    ],
  },
  conquistas: {
    title: 'Conquistas',
    summary: 'Acompanhe medalhas desbloqueadas e o que falta para completar o perfil.',
    steps: [
      'Toque em uma conquista para ver o critério de desbloqueio.',
      'Treinos, missões e duelos liberam novas medalhas.',
      'O progresso é mantido no backup JSON.',
    ],
  },
  ajustes: {
    title: 'Ajustes & Backup',
    summary: 'Personalize o layout, o áudio, o RankBadge e exporte seu progresso.',
    steps: [
      'Defina a densidade da interface (Automática, Compacta, Confortável ou Ampla).',
      'Exporte o “Backup Total” antes de limpar o navegador ou trocar de aparelho.',
      'Ative o login Google apenas se quiser sincronizar com a nuvem.',
    ],
    action: { label: 'Visão geral', path: '/sobre' },
  },
  sobre: {
    title: 'Visão Geral & Apoio',
    summary: 'Conheça o projeto, o roteiro e como apoiar o desenvolvimento gratuito.',
    steps: [
      'Veja os módulos de treino e RPG integrados.',
      'Consulte o roteiro de funcionalidades futuras.',
      'O app é MIT, sem anúncios e sem login obrigatório.',
    ],
  },
  sincronizar: {
    title: 'Sincronizar Ficha',
    summary: 'Importe ou exporte sua ficha de academia e dados de treino.',
    steps: [
      'Cole o texto da ficha ou importe um arquivo compatível.',
      'Confira o resultado antes de aplicar às rotinas.',
      'Faça um Backup Total para guardar tudo em JSON.',
    ],
  },
};

export function getScreenGuide(tab: string): ScreenGuide | undefined {
  return SCREEN_GUIDES[tab];
}
