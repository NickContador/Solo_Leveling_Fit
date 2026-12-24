import { useEffect, useMemo, useState } from 'react';

export const TAILWIND_BREAKPOINTS = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
} as const;

export type TailwindBreakpoint = 'base' | keyof typeof TAILWIND_BREAKPOINTS;
export type LayoutDensity = 'compact' | 'comfortable' | 'spacious';

export interface ResponsiveBreakpointsState {
  sm: boolean;
  md: boolean;
  lg: boolean;
  xl: boolean;
  '2xl': boolean;
}

export interface ResponsiveSpacingTokens {
  pageStack: string;
  sectionGap: string;
  gridGap: string;
  compactGap: string;
  cardPadding: string;
  subCardPadding: string;
  modalPadding: string;
  touchTarget: string;
  chartHeight: string;
}

export interface ResponsiveTypographyTokens {
  heroTitle: string;
  sectionTitle: string;
  cardTitle: string;
  statValue: string;
  bodyText: string;
  microLabel: string;
  badgeText: string;
}

export interface ResponsiveLayoutState {
  width: number;
  breakpoint: TailwindBreakpoint;
  breakpoints: ResponsiveBreakpointsState;
  isSmallMobile: boolean;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  density: LayoutDensity;
  isCompact: boolean;
  spacing: ResponsiveSpacingTokens;
  typography: ResponsiveTypographyTokens;
}

export function getActiveTailwindBreakpoint(width: number): TailwindBreakpoint {
  if (width >= TAILWIND_BREAKPOINTS['2xl']) return '2xl';
  if (width >= TAILWIND_BREAKPOINTS.xl) return 'xl';
  if (width >= TAILWIND_BREAKPOINTS.lg) return 'lg';
  if (width >= TAILWIND_BREAKPOINTS.md) return 'md';
  if (width >= TAILWIND_BREAKPOINTS.sm) return 'sm';
  return 'base';
}

export function resolveResponsiveLayout(
  width: number,
  densityOverride?: LayoutDensity
): ResponsiveLayoutState {
  const safeWidth = Number.isFinite(width) && width > 0 ? Math.round(width) : TAILWIND_BREAKPOINTS.lg;

  const breakpoints: ResponsiveBreakpointsState = {
    sm: safeWidth >= TAILWIND_BREAKPOINTS.sm,
    md: safeWidth >= TAILWIND_BREAKPOINTS.md,
    lg: safeWidth >= TAILWIND_BREAKPOINTS.lg,
    xl: safeWidth >= TAILWIND_BREAKPOINTS.xl,
    '2xl': safeWidth >= TAILWIND_BREAKPOINTS['2xl'],
  };

  const breakpoint = getActiveTailwindBreakpoint(safeWidth);
  const isSmallMobile = !breakpoints.sm;
  const isMobile = !breakpoints.md;
  const isTablet = breakpoints.md && !breakpoints.lg;
  const isDesktop = breakpoints.lg;

  const density: LayoutDensity =
    densityOverride ??
    (isSmallMobile ? 'compact' : isDesktop ? 'spacious' : 'comfortable');

  const isCompact = density === 'compact';

  const spacing: ResponsiveSpacingTokens =
    density === 'compact'
      ? {
          pageStack: 'space-y-4 pb-20',
          sectionGap: 'gap-3',
          gridGap: 'gap-2.5',
          compactGap: 'gap-2',
          cardPadding: 'p-3.5',
          subCardPadding: 'p-2.5',
          modalPadding: 'p-4',
          touchTarget: 'min-h-[44px]',
          chartHeight: 'h-36',
        }
      : density === 'comfortable'
      ? {
          pageStack: 'space-y-5 pb-20',
          sectionGap: 'gap-4',
          gridGap: 'gap-3.5',
          compactGap: 'gap-2.5',
          cardPadding: 'p-5',
          subCardPadding: 'p-3',
          modalPadding: 'p-5',
          touchTarget: 'min-h-[44px]',
          chartHeight: 'h-40',
        }
      : {
          pageStack: 'space-y-6 pb-20',
          sectionGap: 'gap-5',
          gridGap: 'gap-4',
          compactGap: 'gap-3',
          cardPadding: 'p-6',
          subCardPadding: 'p-3.5',
          modalPadding: 'p-6',
          touchTarget: 'min-h-[40px]',
          chartHeight: 'h-44',
        };

  const typography: ResponsiveTypographyTokens =
    density === 'compact'
      ? {
          heroTitle: 'text-xl font-extrabold',
          sectionTitle: 'text-base font-extrabold',
          cardTitle: 'text-sm font-bold',
          statValue: 'text-xl font-black',
          bodyText: 'text-xs leading-snug',
          microLabel: 'text-[10px]',
          badgeText: 'text-[10px]',
        }
      : density === 'comfortable'
      ? {
          heroTitle: 'text-2xl font-extrabold',
          sectionTitle: 'text-lg font-extrabold',
          cardTitle: 'text-base font-bold',
          statValue: 'text-2xl font-black',
          bodyText: 'text-sm leading-relaxed',
          microLabel: 'text-[11px]',
          badgeText: 'text-[11px]',
        }
      : {
          heroTitle: 'text-3xl font-extrabold',
          sectionTitle: 'text-xl font-extrabold',
          cardTitle: 'text-lg font-bold',
          statValue: 'text-3xl font-black',
          bodyText: 'text-sm leading-relaxed',
          microLabel: 'text-xs',
          badgeText: 'text-xs',
        };

  return {
    width: safeWidth,
    breakpoint,
    breakpoints,
    isSmallMobile,
    isMobile,
    isTablet,
    isDesktop,
    density,
    isCompact,
    spacing,
    typography,
  };
}

export interface UseResponsiveLayoutOptions {
  densityOverride?: LayoutDensity;
}

function readViewportWidth(): number {
  if (typeof window === 'undefined') {
    return TAILWIND_BREAKPOINTS.lg;
  }
  return window.innerWidth || document.documentElement?.clientWidth || TAILWIND_BREAKPOINTS.lg;
}

/**
 * Gerencia breakpoints do Tailwind CSS via matchMedia + resize e fornece
 * tokens dinâmicos de densidade de conteúdo, tipografia e espaçamentos.
 */
export function useResponsiveLayout(
  options?: UseResponsiveLayoutOptions
): ResponsiveLayoutState {
  const [width, setWidth] = useState<number>(() => readViewportWidth());

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const updateWidth = () => {
      const next = readViewportWidth();
      setWidth(prev => (prev === next ? prev : next));
    };

    updateWidth();

    const queries = Object.values(TAILWIND_BREAKPOINTS).map(bp =>
      window.matchMedia ? window.matchMedia(`(min-width: ${bp}px)`) : null
    );

    queries.forEach(mq => {
      if (!mq) return;
      if (typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', updateWidth);
      } else if (typeof mq.addListener === 'function') {
        mq.addListener(updateWidth);
      }
    });

    window.addEventListener('resize', updateWidth, { passive: true });
    window.addEventListener('orientationchange', updateWidth, { passive: true });

    return () => {
      queries.forEach(mq => {
        if (!mq) return;
        if (typeof mq.removeEventListener === 'function') {
          mq.removeEventListener('change', updateWidth);
        } else if (typeof mq.removeListener === 'function') {
          mq.removeListener(updateWidth);
        }
      });
      window.removeEventListener('resize', updateWidth);
      window.removeEventListener('orientationchange', updateWidth);
    };
  }, []);

  return useMemo(
    () => resolveResponsiveLayout(width, options?.densityOverride),
    [width, options?.densityOverride]
  );
}
