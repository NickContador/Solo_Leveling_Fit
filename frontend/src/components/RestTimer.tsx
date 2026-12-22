import { useEffect, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { formatClock } from '../fitness/history';
import { notifyRestDone } from '../fitness/sound';

interface RestTimerProps {
  endsAt: number;
  duration: number;
  soundEnabled: boolean;
  onAdjust: (deltaSec: number) => void;
  onDismiss: () => void;
}

export function RestTimer({ endsAt, duration, soundEnabled, onAdjust, onDismiss }: RestTimerProps) {
  const [now, setNow] = useState(() => Date.now());
  const firedRef = useRef(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  const remaining = Math.max(0, Math.ceil((endsAt - now) / 1000));
  const finished = remaining <= 0;

  useEffect(() => {
    if (finished && !firedRef.current) {
      firedRef.current = true;
      notifyRestDone(soundEnabled);
    }
    if (!finished) firedRef.current = false;
  }, [finished, soundEnabled]);

  const progress = Math.min(100, Math.max(0, (remaining / Math.max(1, duration)) * 100));

  return (
    <div className={`rest-timer ${finished ? 'finished' : ''}`} role="timer" aria-live="polite" aria-label="Temporizador de descanso">
      <div className="rest-top">
        <div>
          <span className="rest-label">{finished ? 'DESCANSO CONCLUÍDO' : 'DESCANSO'}</span>
          <div className="rest-clock">{finished ? '00:00' : formatClock(remaining)}</div>
        </div>
        <div className="rest-actions">
          {!finished && (
            <>
              <button type="button" className="rest-btn" onClick={() => onAdjust(-15)} aria-label="Diminuir 15 segundos">
                <Minus size={13} /> 15s
              </button>
              <button type="button" className="rest-btn" onClick={() => onAdjust(15)} aria-label="Aumentar 15 segundos">
                <Plus size={13} /> 15s
              </button>
            </>
          )}
          <button type="button" className="rest-btn rest-skip" onClick={onDismiss}>
            {finished ? 'Fechar' : 'Pular'}
          </button>
        </div>
      </div>
      <div className="rest-bar" aria-hidden="true">
        <i style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}
