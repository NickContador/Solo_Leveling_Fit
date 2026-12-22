import { useEffect, useRef, useState } from 'react';

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
  addEventListener?: (type: string, listener: () => void) => void;
}

type WakeLockNavigator = Navigator & {
  wakeLock?: {
    request: (type: 'screen') => Promise<WakeLockSentinelLike>;
  };
};

function getWakeLock(): WakeLockNavigator['wakeLock'] | undefined {
  if (typeof navigator === 'undefined') return undefined;
  return (navigator as WakeLockNavigator).wakeLock;
}

/**
 * Mantém a tela ligada enquanto `enabled` for true.
 * Re-adquire o wake lock ao voltar para a aba (visibilitychange) e libera ao sair.
 */
export function useWakeLock(enabled: boolean): { supported: boolean; active: boolean } {
  const supported = Boolean(getWakeLock());
  const [active, setActive] = useState(false);
  const sentinelRef = useRef<WakeLockSentinelLike | null>(null);

  useEffect(() => {
    if (!enabled || !supported) {
      setActive(false);
      return;
    }
    let cancelled = false;

    const request = async () => {
      try {
        if (document.visibilityState !== 'visible') return;
        if (sentinelRef.current && !sentinelRef.current.released) {
          setActive(true);
          return;
        }
        const sentinel = await getWakeLock()!.request('screen');
        if (cancelled) {
          sentinel.release().catch(() => { /* noop */ });
          return;
        }
        sentinelRef.current = sentinel;
        setActive(true);
        sentinel.addEventListener?.('release', () => {
          if (!cancelled && sentinelRef.current === sentinel) {
            sentinelRef.current = null;
            setActive(false);
          }
        });
      } catch {
        if (!cancelled) setActive(false);
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void request();
      } else {
        setActive(false);
        const current = sentinelRef.current;
        sentinelRef.current = null;
        if (current && !current.released) current.release().catch(() => { /* noop */ });
      }
    };

    void request();
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      const sentinel = sentinelRef.current;
      sentinelRef.current = null;
      if (sentinel && !sentinel.released) {
        sentinel.release().catch(() => { /* noop */ });
      }
    };
  }, [enabled, supported]);

  return { supported, active };
}
