import { useEffect, useState } from 'react';
import { Check, Circle, ListChecks, Moon, Plus, Sparkles, Timer, Trash, X } from 'lucide-react';
import type { ExerciseMode, ProgressionPolicy, WorkoutSet } from '../fitness/types';
import { useFitnessStore } from '../fitness/store';
import { useGamificationStore } from '../gamification/store';
import { useWakeLock } from '../fitness/wakelock';
import { activeDoneSetCount, isSetFilled, targetLabel } from '../fitness/workout';
import { formatClock, lastDoneSets, setSummary } from '../fitness/history';
import { RestTimer } from './RestTimer';
import { ExercisePicker } from './ExercisePicker';

interface WorkoutSessionProps {
  onClose: () => void;
}

const policyLabel = (policy: ProgressionPolicy) => {
  if (policy === 'linear') return 'linear';
  if (policy === 'double') return 'dupla';
  if (policy === 'time') return 'tempo';
  return 'manual';
};

type NumberField = 'w' | 'r' | 'sec' | 'min' | 'speed';

export function WorkoutSession({ onClose }: WorkoutSessionProps) {
  const active = useFitnessStore(s => s.active);
  const workouts = useFitnessStore(s => s.workouts);
  const settings = useFitnessStore(s => s.settings);
  const completeSet = useFitnessStore(s => s.completeSet);
  const updateSet = useFitnessStore(s => s.updateSet);
  const addSet = useFitnessStore(s => s.addSet);
  const removeSet = useFitnessStore(s => s.removeSet);
  const removeActiveExercise = useFitnessStore(s => s.removeActiveExercise);
  const addExercise = useFitnessStore(s => s.addExercise);
  const cancelWorkout = useFitnessStore(s => s.cancelWorkout);
  const finishWorkout = useFitnessStore(s => s.finishWorkout);

  const awardSet = useGamificationStore(s => s.completeSet);
  const recordPersonalRecord = useGamificationStore(s => s.recordPersonalRecord);
  const awardWorkout = useGamificationStore(s => s.completeWorkout);

  const [now, setNow] = useState(() => Date.now());
  const [pickerOpen, setPickerOpen] = useState(false);
  const [rest, setRest] = useState<{ endsAt: number; duration: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const wake = useWakeLock(Boolean(active) && settings.keepAwake);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  if (!active) return null;

  const doneCount = activeDoneSetCount(active);
  const elapsedSec = Math.max(0, Math.floor((now - active.startedAt) / 1000));

  const startRest = () => {
    const duration = settings.restSec;
    setRest({ endsAt: Date.now() + duration * 1000, duration });
  };

  const adjustRest = (deltaSec: number) => {
    setRest(current => {
      if (!current) return current;
      const endsAt = Math.max(Date.now(), current.endsAt + deltaSec * 1000);
      return { endsAt, duration: Math.max(1, current.duration + deltaSec) };
    });
  };

  const onToggleSet = (entryId: string, set: WorkoutSet, mode: ExerciseMode) => {
    if (!set.done && !isSetFilled(mode, set)) {
      setError('Preencha os valores da série antes de concluir (reps, kg, segundos ou minutos).');
      return;
    }
    setError(null);
    const result = completeSet(entryId, set.id);
    if (!result.completed) return;
    if (result.firstTime) awardSet();
    if (result.isPR && result.firstTime) recordPersonalRecord();
    startRest();
  };

  const onNumberChange = (entryId: string, setId: string, field: NumberField, raw: string) => {
    const value = raw === '' ? undefined : Number(raw);
    updateSet(entryId, setId, { [field]: value } as Partial<WorkoutSet>);
  };

  const onRemoveExercise = (entryId: string) => {
    const entry = active.entries.find(e => e.id === entryId);
    if (!entry) return;
    if (entry.sets.some(s => s.done) && !window.confirm('Remover este exercício? As séries concluídas dele não entrarão no treino.')) return;
    removeActiveExercise(entryId);
  };

  const onFinish = () => {
    const finished = finishWorkout();
    if (!finished) {
      setError('Conclua pelo menos uma série antes de finalizar o treino.');
      return;
    }
    setError(null);
    setRest(null);
    awardWorkout();
    onClose();
  };

  const onCancel = () => {
    if (doneCount > 0 || active.entries.length > 0) {
      if (!window.confirm('Cancelar este treino? As séries não finalizadas serão descartadas.')) return;
    }
    cancelWorkout();
    setRest(null);
    onClose();
  };

  return (
    <div className="session-overlay" role="dialog" aria-modal="true" aria-label={`Treino em andamento: ${active.name}`}>
      <div className="session-panel">
        <header className="session-header">
          <div>
            <p className="eyebrow"><span />TREINO EM ANDAMENTO</p>
            <h2>{active.name}</h2>
            <div className="session-meta">
              <span className="session-clock" aria-label="Tempo de treino">{formatClock(elapsedSec)}</span>
              <span className="chip"><ListChecks size={11} /> {doneCount} série{doneCount === 1 ? '' : 's'} concluída{doneCount === 1 ? '' : 's'}</span>
              <span className="chip"><Timer size={11} /> Descanso {settings.restSec}s</span>
              {settings.keepAwake && wake.supported && (
                <span className="chip"><Moon size={11} /> {wake.active ? 'Tela sempre ligada' : 'Tela ligada em espera'}</span>
              )}
            </div>
          </div>
          <div className="session-actions">
            <button type="button" className="btn-ghost" onClick={onCancel}><X size={14} /> Cancelar</button>
            <button type="button" className="btn-finish" onClick={onFinish}><Check size={15} /> Finalizar treino</button>
          </div>
        </header>

        <div className="session-body">
          {error && <p className="session-error" role="alert">{error}</p>}

          {active.entries.length === 0 ? (
            <div className="session-empty">
              <p>Seu treino está vazio. Adicione um exercício da biblioteca para começar.</p>
              <button type="button" className="secondary" onClick={() => setPickerOpen(true)}><Plus size={15} /> Adicionar exercício</button>
            </div>
          ) : active.entries.map(entry => {
            const mode = entry.exercise.mode;
            const lastSets = lastDoneSets(workouts, entry.exercise.id);
            return (
              <article className="entry-card" key={entry.id}>
                <div className="entry-head">
                  <div>
                    <h3>{entry.exercise.name}</h3>
                    <div className="entry-tags">
                      <span className="chip">{entry.exercise.group}</span>
                      <span className="chip">{entry.exercise.equipment}</span>
                      {entry.exercise.bodyweight && <span className="chip">Peso corporal</span>}
                      {entry.exercise.perSide && <span className="chip">Por lado</span>}
                      {entry.target.policy && entry.target.policy !== 'off' && (
                        <span className="chip violet">Progressão {policyLabel(entry.target.policy)}</span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="icon-ghost"
                    onClick={() => onRemoveExercise(entry.id)}
                    aria-label={`Remover ${entry.exercise.name}`}
                    title="Remover exercício"
                  >
                    <Trash size={16} />
                  </button>
                </div>

                <p className="entry-hint">
                  Meta: <b>{targetLabel(entry.target, mode, entry.exercise.bodyweight, entry.exercise.perSide)}</b>
                  {entry.reason && (
                    <>
                      {' · '}
                      <Sparkles size={11} aria-hidden="true" /> {entry.reason}
                    </>
                  )}
                </p>
                {lastSets.length > 0 && (
                  <p className="entry-last">
                    Último treino: {lastSets.slice(0, 4).map(s => setSummary(s, mode, entry.exercise.bodyweight)).join(' · ')}
                  </p>
                )}

                <div className="entry-sets">
                  {entry.sets.map((set, index) => (
                    <div className={`set-row ${set.done ? 'done' : ''}`} key={set.id}>
                      <span className="set-index">{index + 1}</span>
                      {set.done ? (
                        <span className="set-summary">
                          {setSummary(set, mode, entry.exercise.bodyweight)}
                          {set.pr && <em className="pr-badge">PR</em>}
                        </span>
                      ) : (
                        <div className="set-inputs">
                          {mode === 'reps' && (
                            <>
                              <label>
                                kg
                                <input
                                  type="number"
                                  inputMode="decimal"
                                  step="0.5"
                                  min="0"
                                  value={set.w ?? ''}
                                  onChange={e => onNumberChange(entry.id, set.id, 'w', e.target.value)}
                                  aria-label={`Carga da série ${index + 1} de ${entry.exercise.name}`}
                                />
                              </label>
                              <label>
                                reps
                                <input
                                  type="number"
                                  inputMode="numeric"
                                  step="1"
                                  min="1"
                                  value={set.r ?? ''}
                                  onChange={e => onNumberChange(entry.id, set.id, 'r', e.target.value)}
                                  aria-label={`Repetições da série ${index + 1} de ${entry.exercise.name}`}
                                />
                              </label>
                            </>
                          )}
                          {mode === 'time' && (
                            <label>
                              segundos
                              <input
                                type="number"
                                inputMode="numeric"
                                step="5"
                                min="1"
                                value={set.sec ?? ''}
                                onChange={e => onNumberChange(entry.id, set.id, 'sec', e.target.value)}
                                aria-label={`Segundos da série ${index + 1} de ${entry.exercise.name}`}
                              />
                            </label>
                          )}
                          {mode === 'cardio' && (
                            <>
                              <label>
                                min
                                <input
                                  type="number"
                                  inputMode="numeric"
                                  step="1"
                                  min="1"
                                  value={set.min ?? ''}
                                  onChange={e => onNumberChange(entry.id, set.id, 'min', e.target.value)}
                                  aria-label={`Minutos da série ${index + 1} de ${entry.exercise.name}`}
                                />
                              </label>
                              <label>
                                km/h
                                <input
                                  type="number"
                                  inputMode="decimal"
                                  step="0.5"
                                  min="0"
                                  value={set.speed ?? ''}
                                  onChange={e => onNumberChange(entry.id, set.id, 'speed', e.target.value)}
                                  aria-label={`Velocidade da série ${index + 1} de ${entry.exercise.name}`}
                                />
                              </label>
                            </>
                          )}
                        </div>
                      )}
                      <button
                        type="button"
                        className={`set-check ${set.done ? 'is-done' : ''}`}
                        onClick={() => onToggleSet(entry.id, set, mode)}
                        aria-label={set.done ? `Desmarcar série ${index + 1}` : `Concluir série ${index + 1}`}
                        title={set.done ? 'Desmarcar série' : 'Concluir série'}
                      >
                        {set.done ? <Check size={16} /> : <Circle size={16} />}
                      </button>
                      <button
                        type="button"
                        className="icon-ghost"
                        onClick={() => removeSet(entry.id, set.id)}
                        aria-label={`Remover série ${index + 1}`}
                        title="Remover série"
                      >
                        <X size={15} />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="entry-actions">
                  <button type="button" className="text-link" onClick={() => addSet(entry.id)}>
                    <Plus size={14} /> Adicionar série
                  </button>
                  <span className="muted small">{entry.sets.length} série{entry.sets.length === 1 ? '' : 's'} planejada{entry.sets.length === 1 ? '' : 's'}</span>
                </div>
              </article>
            );
          })}

          {active.entries.length > 0 && (
            <button type="button" className="add-exercise-btn" onClick={() => setPickerOpen(true)}>
              <Plus size={16} /> Adicionar exercício
            </button>
          )}
        </div>

        <footer className="session-footer">
          <p className="muted small">Cada série concluída rende XP. Finalize para salvar o treino no histórico, manter a sequência e avançar nas missões.</p>
          <button type="button" className="primary" onClick={onFinish}><Check size={16} /> Finalizar treino</button>
        </footer>
      </div>

      {rest && (
        <RestTimer
          endsAt={rest.endsAt}
          duration={rest.duration}
          soundEnabled={settings.sound}
          onAdjust={adjustRest}
          onDismiss={() => setRest(null)}
        />
      )}

      {pickerOpen && (
        <ExercisePicker
          onClose={() => setPickerOpen(false)}
          onPick={exercise => {
            addExercise(exercise);
            setPickerOpen(false);
            setError(null);
          }}
        />
      )}
    </div>
  );
}
