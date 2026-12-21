# Notas de integração

## Gamificação (`frontend/src/gamification/`)
Store Zustand com persistência local (`ascend-fit-gamification`) para:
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

## Sincronização de ficha (`frontend/src/academy_sync/`)
```ts
import { parseFicha, mergeFicha } from './academy_sync/parser';

const novos = parseFicha(conteudo, 'text'); // 'text' | 'csv' | 'json' | 'befit'
const sincronizados = mergeFicha(existentes, novos);
```
Regras: itens sincronizados atualizam nome/séries/reps/peso da ficha mas preservam `userWeight`; itens do usuário (`isUserOwned`) são mantidos.

## Backup
- Exportação/importação JSON disponível na UI (e via `exportState()` / `importState()` no store).
