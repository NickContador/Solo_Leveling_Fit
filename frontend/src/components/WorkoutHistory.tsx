import { Dumbbell, ListChecks, Timer } from 'lucide-react';
import { useFitnessStore } from '../fitness/store';
import {
  doneSetCount,
  formatDurationMinutes,
  formatWorkoutDateTime,
  sortWorkouts,
  totalVolume,
} from '../fitness/history';
import { formatKg } from '../fitness/onerm';

export function WorkoutHistory() {
  const workouts = useFitnessStore(s => s.workouts);
  const sorted = sortWorkouts(workouts).slice(0, 6);
  const volume = totalVolume(workouts);

  return (
    <section className="history-card" aria-label="Histórico de treinos">
      <div className="history-head">
        <div>
          <h3 className="subhead">Histórico de treinos</h3>
          <p className="muted">Seus treinos finalizados ficam salvos neste dispositivo e entram no backup.</p>
        </div>
        {workouts.length > 0 && (
          <div className="history-totals">
            <span><b>{workouts.length}</b> treino{workouts.length === 1 ? '' : 's'}</span>
            {volume > 0 && <span><b>{formatKg(volume)}</b> kg de volume</span>}
          </div>
        )}
      </div>

      {sorted.length === 0 ? (
        <p className="history-empty">Nenhum treino registrado ainda. Inicie uma missão na seção de treinos para construir seu histórico.</p>
      ) : (
        <div className="history-list">
          {sorted.map(workout => (
            <article className="history-item" key={workout.id}>
              <div>
                <h4>{workout.name}</h4>
                <p>
                  {formatWorkoutDateTime(workout.finishedAt)} ·{' '}
                  {workout.entries.slice(0, 4).map(e => e.name).join(', ')}
                  {workout.entries.length > 4 ? '…' : ''}
                </p>
              </div>
              <div className="history-metrics">
                <span><Timer size={12} /> {formatDurationMinutes(workout.durationMin)}</span>
                <span><ListChecks size={12} /> {doneSetCount(workout)} séries</span>
                {workout.totalVolumeKg > 0 && <span><Dumbbell size={12} /> {formatKg(workout.totalVolumeKg)} kg</span>}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
