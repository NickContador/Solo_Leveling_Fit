# Notas de integração

Este repositório contém dois blocos reutilizáveis no frontend:

- `frontend/src/gamification/`: store Zustand com persistência local (`ascend-fit-gamification`) para nível, XP, atributos, missões e conquistas.
- `frontend/src/academy_sync/`: parser de ficha (texto/CSV/JSON) e merge que preserva cargas ajustadas pelo usuário.

## Como usar o store

```ts
import { useGamificationStore } from './gamification/store';

const { stats, missions, completeWorkout, completeSet, recordPersonalRecord } = useGamificationStore();
```

## Como importar ficha da academia

```ts
import { parseFicha, mergeFicha } from './academy_sync/parser';

const novos = parseFicha(conteudo, 'text'); // 'text' | 'csv' | 'json'
const sincronizados = mergeFicha(existentes, novos);
```
