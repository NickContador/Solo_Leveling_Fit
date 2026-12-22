import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Plus, Search, X } from 'lucide-react';
import type { Exercise, ExerciseMode } from '../fitness/types';
import { MUSCLE_GROUPS, allExercises, defaultTarget, filterExercises } from '../fitness/catalog';
import { useFitnessStore } from '../fitness/store';

interface ExercisePickerProps {
  onClose: () => void;
  onPick: (exercise: Exercise) => void;
}

const modeLabel = (mode: ExerciseMode) => (mode === 'reps' ? 'repetições' : mode === 'time' ? 'tempo' : 'cardio');

export function ExercisePicker({ onClose, onPick }: ExercisePickerProps) {
  const customExercises = useFitnessStore(s => s.customExercises);
  const addCustomExercise = useFitnessStore(s => s.addCustomExercise);

  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('Todos');
  const [customOpen, setCustomOpen] = useState(false);
  const [name, setName] = useState('');
  const [customGroup, setCustomGroup] = useState('Peito');
  const [equipment, setEquipment] = useState('Livre');
  const [mode, setMode] = useState<ExerciseMode>('reps');
  const [bodyweight, setBodyweight] = useState(false);
  const [perSide, setPerSide] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const groups = useMemo(() => {
    const known = new Set<string>(MUSCLE_GROUPS);
    const extra = customExercises.map(e => e.group).filter(g => !known.has(g));
    return ['Todos', ...MUSCLE_GROUPS, ...Array.from(new Set(extra))];
  }, [customExercises]);

  const list = useMemo(
    () => filterExercises(allExercises(customExercises), query, group),
    [customExercises, query, group],
  );

  const handleCustomSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setFormError('Informe o nome do exercício.');
      return;
    }
    const created = addCustomExercise({ name, group: customGroup, equipment, mode, bodyweight, perSide });
    if (!created) {
      setFormError('Não foi possível criar o exercício.');
      return;
    }
    onPick(created);
    onClose();
  };

  return (
    <div className="picker-overlay" role="dialog" aria-modal="true" aria-label="Adicionar exercício" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="picker-panel">
        <header className="picker-head">
          <div>
            <h3>Adicionar exercício</h3>
            <p className="muted small">Biblioteca com {allExercises(customExercises).length} exercícios em pt-BR.</p>
          </div>
          <button type="button" className="icon-ghost" onClick={onClose} aria-label="Fechar seletor de exercícios"><X size={17} /></button>
        </header>

        {customOpen ? (
          <form className="custom-form" onSubmit={handleCustomSubmit}>
            <p className="muted small">Crie um exercício que não está na biblioteca. Ele ficará salvo neste dispositivo.</p>
            <label>
              Nome do exercício
              <input autoFocus value={name} onChange={e => setName(e.target.value)} placeholder="Ex.: Rosca inversa na polia" maxLength={60} />
            </label>
            <div className="form-row">
              <label>
                Grupo muscular
                <select value={customGroup} onChange={e => setCustomGroup(e.target.value)}>
                  {[...MUSCLE_GROUPS, 'Outros'].map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </label>
              <label>
                Equipamento
                <input value={equipment} onChange={e => setEquipment(e.target.value)} placeholder="Barra, halteres, cabo..." maxLength={30} />
              </label>
            </div>
            <label>
              Tipo de registro
              <select value={mode} onChange={e => setMode(e.target.value as ExerciseMode)}>
                <option value="reps">Repetições (kg × reps)</option>
                <option value="time">Tempo (segundos)</option>
                <option value="cardio">Cardio (min · km/h)</option>
              </select>
            </label>
            <div className="form-checks">
              <label className="toggle"><input type="checkbox" checked={bodyweight} onChange={e => setBodyweight(e.target.checked)} /> Peso corporal</label>
              <label className="toggle"><input type="checkbox" checked={perSide} onChange={e => setPerSide(e.target.checked)} /> Por lado</label>
            </div>
            {formError && <p className="session-error" role="alert">{formError}</p>}
            <div className="picker-footer picker-footer-inline">
              <button type="button" className="text-link" onClick={() => { setCustomOpen(false); setFormError(null); }}>← Voltar para a biblioteca</button>
              <button type="submit" className="primary"><Plus size={15} /> Criar e adicionar</button>
            </div>
          </form>
        ) : (
          <>
            <div className="picker-search-wrap">
              <Search size={15} aria-hidden="true" />
              <input
                autoFocus
                className="picker-search"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Buscar por nome, grupo ou equipamento..."
                aria-label="Buscar exercício"
              />
            </div>
            <div className="picker-groups" role="group" aria-label="Filtrar por grupo muscular">
              {groups.map(g => (
                <button
                  key={g}
                  type="button"
                  className={`picker-chip ${group === g ? 'active' : ''}`}
                  onClick={() => setGroup(g)}
                  aria-pressed={group === g}
                >
                  {g}
                </button>
              ))}
            </div>
            <div className="picker-list">
              {list.length === 0 ? (
                <p className="picker-empty">Nenhum exercício encontrado. Tente outro termo ou crie um exercício personalizado.</p>
              ) : list.map(ex => (
                <button
                  key={ex.id}
                  type="button"
                  className="picker-item"
                  onClick={() => { onPick(ex); onClose(); }}
                  aria-label={`Adicionar ${ex.name}`}
                >
                  <span>
                    <strong>{ex.name}</strong>
                    <small>
                      {ex.group} · {ex.equipment} · {modeLabel(ex.mode)}
                      {ex.bodyweight ? ' · peso corporal' : ''}{ex.perSide ? ' · por lado' : ''}{ex.custom ? ' · personalizado' : ''}
                      {' · '}sugestão {defaultTarget(ex).sets}×{ex.mode === 'time' ? `${defaultTarget(ex).seconds}s` : ex.mode === 'cardio' ? `${defaultTarget(ex).minutes} min` : `${defaultTarget(ex).reps} reps`}
                    </small>
                  </span>
                  <span className="picker-add"><Plus size={15} /> Adicionar</span>
                </button>
              ))}
            </div>
            <footer className="picker-footer">
              <span className="muted small">Os exercícios têm sugestão de séries e progressão automática.</span>
              <button type="button" className="secondary" onClick={() => { setCustomOpen(true); setFormError(null); }}>
                <Plus size={15} /> Criar exercício personalizado
              </button>
            </footer>
          </>
        )}
      </div>
    </div>
  );
}
