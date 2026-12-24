import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import {
  readDensityPreference,
  resolveScreenProfile,
  writeDensityPreference,
  type DensityPreference,
  type ScreenProfile,
} from '../config/screenProfiles';

interface ScreenProfileContextValue {
  profile: ScreenProfile;
  setDensityPreference: (preference: DensityPreference) => void;
  guideOpen: boolean;
  setGuideOpen: (open: boolean) => void;
  toggleGuide: () => void;
}

const ScreenProfileContext = createContext<ScreenProfileContextValue | null>(null);

function readEnvironmentFlags() {
  if (typeof window === 'undefined') {
    return { height: 800, isTouch: false, isStandalone: false };
  }
  const isTouch = window.matchMedia
    ? window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window
    : 'ontouchstart' in window;
  const isStandalone = window.matchMedia
    ? window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true
    : false;
  return {
    height: window.innerHeight || document.documentElement?.clientHeight || 800,
    isTouch,
    isStandalone,
  };
}

export const ScreenProfileProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const layout = useResponsiveLayout();
  const [densityPreference, setDensityPreferenceState] = useState<DensityPreference>(() =>
    readDensityPreference()
  );
  const [flags, setFlags] = useState(readEnvironmentFlags);
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const update = () => setFlags(readEnvironmentFlags());
    const coarse = window.matchMedia ? window.matchMedia('(pointer: coarse)') : null;
    const standalone = window.matchMedia ? window.matchMedia('(display-mode: standalone)') : null;

    update();
    window.addEventListener('resize', update, { passive: true });
    window.addEventListener('orientationchange', update, { passive: true });

    const listen = (mq: MediaQueryList | null) => {
      if (!mq) return;
      if (typeof mq.addEventListener === 'function') mq.addEventListener('change', update);
      else if (typeof mq.addListener === 'function') mq.addListener(update);
    };
    const unlisten = (mq: MediaQueryList | null) => {
      if (!mq) return;
      if (typeof mq.removeEventListener === 'function') mq.removeEventListener('change', update);
      else if (typeof mq.removeListener === 'function') mq.removeListener(update);
    };
    listen(coarse);
    listen(standalone);

    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      unlisten(coarse);
      unlisten(standalone);
    };
  }, []);

  const setDensityPreference = useCallback((preference: DensityPreference) => {
    setDensityPreferenceState(preference);
    writeDensityPreference(preference);
  }, []);

  const profile = useMemo(
    () =>
      resolveScreenProfile({
        width: layout.width,
        height: flags.height,
        isTouch: flags.isTouch,
        isStandalone: flags.isStandalone,
        density: densityPreference,
      }),
    [layout.width, flags.height, flags.isTouch, flags.isStandalone, densityPreference]
  );

  const value = useMemo<ScreenProfileContextValue>(
    () => ({
      profile,
      setDensityPreference,
      guideOpen,
      setGuideOpen,
      toggleGuide: () => setGuideOpen(prev => !prev),
    }),
    [profile, setDensityPreference, guideOpen]
  );

  return (
    <ScreenProfileContext.Provider value={value}>{children}</ScreenProfileContext.Provider>
  );
};

export function useScreenProfile(): ScreenProfileContextValue {
  const ctx = useContext(ScreenProfileContext);
  if (!ctx) {
    throw new Error('useScreenProfile precisa estar dentro de ScreenProfileProvider');
  }
  return ctx;
}
