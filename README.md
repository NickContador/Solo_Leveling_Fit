# Ascend Fit

Aplicação fitness gamificada (web/mobile/tablet) com progressão local: missões, XP, níveis, sequência e conquistas. MVP local-first (dados salvos no dispositivo, com backup JSON).

## O que está implementado
- **Landing + painel real** integrados ao estado do caçador (nível, XP, rank, sequência, missões, conquistas).
- **Gamificação persistida** em `localStorage` (`ascend-fit-gamification`) com reset diário/semanal automático.
- **Sincronização de ficha** (parser texto/CSV/JSON) e ação de concluir missão de sync.
- **Backup/restore JSON** (exportar/importar progresso).
- **PWA** (instalável, atualização automática via service worker) + `vercel.json`.
- **Backend mínimo** (FastAPI) apenas para health/configuração futura.

## Executar localmente

### Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Acesse http://localhost:5173.

Build/preview:

```bash
cd frontend
npm run typecheck
npm run build
npm run preview
```

### Backend (FastAPI, opcional)

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

API: http://localhost:8000 (`/health`).

## Estrutura

```text
Solo_Leveling_Fit/
├── frontend/
│   ├── public/              # favicon/PWA assets
│   ├── src/
│   │   ├── main.tsx         # App integrada (UI + store + sync + backup)
│   │   ├── styles.css
│   │   ├── components/      # HunterPanel, MissionCard
│   │   ├── gamification/    # store Zustand (persist), tipos, ranks/XP
│   │   └── academy_sync/    # parser/merge de ficha (texto/CSV/JSON)
│   ├── index.html
│   ├── vite.config.ts       # Vite + PWA (autoUpdate)
│   └── vercel.json          # SPA rewrite + headers no-cache para SW/HTML
├── backend/                 # FastAPI mínimo
└── docs/integracao.md
```

## Dados e privacidade
- O progresso fica no navegador/dispositivo (localStorage). **Não há conta/login neste MVP**.
- Use **Exportar backup** para guardar/restaurar seu progresso.
- Atualizações do PWA não apagam o localStorage; limpar dados do site/apagar o navegador pode apagar o progresso local.

## Deploy (Vercel)
- Importe o repositório no Vercel com **Root Directory = `frontend`**.
- Build command: `npm run build` — Output: `dist`.
- O `vercel.json` já inclui rewrite de SPA e no-cache para `sw.js`/`index.html`.
