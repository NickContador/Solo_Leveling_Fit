# Notas de integração

## Gamificação (`frontend/src/gamification/`)
Store Zustand com persistência local (`ascend-fit-gamification:v2:<guest|uid>`) para:
- stats (nível, XP, atributos, treinos, streak/bestStreak)
- missões diárias/semanais (com reset automático por dia/semana)
- conquistas
- eventos (feedback de XP/level-up/missão/conquista)

Uso:
```ts
import { useGamificationStore } from './gamification/store';

const {
  stats, missions, achievements, events,
  completeWorkout, completeSet, recordPersonalRecord, completeSyncMission,
  checkResets, dismissEvent, exportState, importState,
} = useGamificationStore();
```

## Treinos (`frontend/src/fitness/`)
- `types.ts`: modelos de exercício, rotina, série, treino ativo e treino finalizado.
- `catalog.ts`: biblioteca própria em pt-BR (69 exercícios), filtros e 3 rotinas iniciais.
- `onerm.ts`: 1RM estimado (Epley, Brzycki, Lombardi; limite de 12 repetições).
- `history.ts`: histórico por exercício, pré-preenchimento, detecção de PR e resumos.
- `progression.ts`: progressão linear, dupla (faixa de reps) e por tempo, com deload de 10% após 3 falhas.
- `workout.ts`: criação de sessão (rotina/livre), séries, finalização e volume.
- `store.ts`: Zustand persistido em `ascend-fit-fitness:v1:<guest|uid>`, com export/import próprios.
- `wakelock.ts` / `sound.ts`: tela sempre ligada e beep/vibração do descanso.

Uso na UI:
```ts
import { useFitnessStore } from './fitness/store';
import { useGamificationStore } from './gamification/store';

// concluir série: useFitnessStore.completeSet(entryId, setId) -> se firstTime, chame completeSet() da gamificação;
//                                                               se isPR, chame recordPersonalRecord().
// finalizar treino: useFitnessStore.finishWorkout() -> se retornar treino, chame completeWorkout() da gamificação.
```

## Sincronização de ficha (`frontend/src/academy_sync/`)
```ts
import { parseFicha, mergeFicha } from './academy_sync/parser';

const novos = parseFicha(conteudo, 'text'); // 'text' | 'csv' | 'json' | 'befit'
const sincronizados = mergeFicha(existentes, novos);
```
Regras: itens sincronizados atualizam nome/séries/reps/peso da ficha mas preservam `userWeight`; itens do usuário (`isUserOwned`) são mantidos.

## Backup
- A UI exporta um backup unificado (`kind: 'ascend-fit-backup'`, `version: 3`) com `gamification` + `fitness` (treinos, treino ativo, exercícios personalizados, rotinas e configurações).
- Backups antigos (apenas gamificação, `version: 2`) continuam importáveis.
- Também é possível usar `exportState()`/`importState()` e `exportFitness()`/`importFitness()` diretamente.
