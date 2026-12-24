import { describe, expect, it } from 'vitest';
import {
  SCREEN_GUIDES,
  getScreenGuide,
  isDensityPreference,
  resolveScreenProfile,
} from './screenProfiles';

describe('perfis adaptativos de tela', () => {
  it('classifica formatos, orientação e modo de navegação por largura', () => {
    const phone = resolveScreenProfile({ width: 375, height: 812 });
    expect(phone.format).toBe('phone');
    expect(phone.orientation).toBe('portrait');
    expect(phone.navMode).toBe('bottom');
    expect(phone.helpMode).toBe('accordion');
    expect(phone.modalMode).toBe('sheet');
    expect(phone.columns.cards).toBe(1);

    const phoneLandscape = resolveScreenProfile({ width: 812, height: 375 });
    expect(phoneLandscape.format).toBe('tablet');
    expect(phoneLandscape.orientation).toBe('landscape');
    expect(phoneLandscape.isShortViewport).toBe(true);
    expect(phoneLandscape.density).toBe('compact');
    expect(phoneLandscape.navMode).toBe('top-scroll');

    const tablet = resolveScreenProfile({ width: 820, height: 1180 });
    expect(tablet.format).toBe('tablet');
    expect(tablet.navMode).toBe('top-scroll');
    expect(tablet.helpMode).toBe('callout');
    expect(tablet.columns.cards).toBe(2);

    const desktop = resolveScreenProfile({ width: 1280, height: 900 });
    expect(desktop.format).toBe('desktop');
    expect(desktop.navMode).toBe('top-full');
    expect(desktop.density).toBe('spacious');
    expect(desktop.columns.cards).toBe(3);

    const wide = resolveScreenProfile({ width: 1920, height: 1080 });
    expect(wide.format).toBe('wide');
    expect(wide.columns.cards).toBe(4);
    expect(wide.columns.stats).toBe(6);
  });

  it('respeita preferência manual de densidade e toque', () => {
    const compactDesktop = resolveScreenProfile({ width: 1440, height: 900, density: 'compact' });
    expect(compactDesktop.density).toBe('compact');
    expect(compactDesktop.touchTarget).toBe('min-h-[44px]');

    const touchTablet = resolveScreenProfile({ width: 820, height: 1180, isTouch: true });
    expect(touchTablet.touchTarget).toBe('min-h-[44px]');

    const mouseDesktop = resolveScreenProfile({ width: 1440, height: 900, isTouch: false });
    expect(mouseDesktop.touchTarget).toBe('min-h-[40px]');

    expect(isDensityPreference('comfortable')).toBe(true);
    expect(isDensityPreference('unknown')).toBe(false);
  });

  it('fornece ajuda contextual para todas as telas do app', () => {
    const telas = [
      'painel', 'treinos', 'rotinas', 'exercicios', '1rm', 'medidas', 'evolucao',
      'duelos', 'bestiario', 'seguranca', 'conquistas', 'ajustes', 'sobre', 'sincronizar',
    ];
    for (const tela of telas) {
      const guia = getScreenGuide(tela);
      expect(guia).toBeDefined();
      expect(guia!.title.length).toBeGreaterThan(3);
      expect(guia!.summary.length).toBeGreaterThan(10);
      expect(guia!.steps.length).toBeGreaterThanOrEqual(2);
    }
    expect(Object.keys(SCREEN_GUIDES)).toHaveLength(telas.length);
    expect(getScreenGuide('inexistente')).toBeUndefined();
  });
});
