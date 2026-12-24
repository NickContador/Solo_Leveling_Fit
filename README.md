# Ascend Fit

Aplicação fitness gamificada (web, mobile e tablet) **100% gratuita, sem anúncios e open source (MIT)**. Une treino guiado de verdade a missões, XP, níveis, sequência e conquistas — com dados salvos no próprio aparelho (local-first).

## Usar e baixar

- **App online (PWA instalável, atualização automática):** https://nickcontador.github.io/Solo_Leveling_Fit/
- **Download direto (zip pronto):** https://github.com/NickContador/Solo_Leveling_Fit/releases/latest
- **Código-fonte:** https://github.com/NickContador/Solo_Leveling_Fit

O app online pode ser instalado no celular ou desktop pelo navegador (Adicionar à tela inicial / Instalar app). As atualizações são aplicadas automaticamente pelo service worker **sem apagar os dados salvos**.

Para usar o zip offline: baixe `ascend-fit-web.zip`, descompacte e publique a pasta `dist` em qualquer hospedagem estática ou rode localmente:

```bash
cd dist
python3 -m http.server 8080
# abra http://localhost:8080
```

## Gratuito e open source

- **Licença MIT** (veja [`LICENSE`](./LICENSE)): use, estude, modifique e distribua mantendo o crédito.
- **Sem paywall, assinatura, login obrigatório ou anúncios** — todos os recursos estão liberados.
- **Local-first:** funciona offline e sem backend; os dados ficam no `localStorage` do dispositivo, com backup JSON exportável/importável.
- Qualquer hospedagem estática gratuita serve (GitHub Pages, Vercel, Netlify, Cloudflare Pages).

## O que está implementado

### Treino guiado real

- **Rotinas prontas:** "Upper body: força", "Cardio da masmorra" e "Mobilidade do caçador", além de **treino livre**.
- **Biblioteca de exercícios em pt-BR** (69 exercícios: peito, costas, pernas, ombros, braços, core, cardio, corpo inteiro e mobilidade) com busca, filtro por grupo muscular e criação de **exercícios personalizados**.
- **Sessão de treino ativa:** séries de repetições (kg × reps), por tempo (segundos) e cardio (min · km/h), com adicionar/remover séries e exercícios.
- **Pré-preenchimento inteligente:** carga/reps do último treino já vêm preenchidas na próxima sessão.
- **Progressão automática:** políticas linear, dupla (faixa de repetições), por tempo e manual (`off`), com **deload de 10%** após 3 sessões sem bater a meta.
- **Recordes pessoais (PR):** detecção por 1RM estimado (Epley/Brzycki/Lombardi, limite de 12 repetições), repetições no peso corporal, tempo e cardio. A primeira sessão de um exercício estabelece a base.
- **Timer de descanso:** configurável (45 s a 5 min), +15 s/−15 s, pular, barra de progresso, sinal sonoro (WebAudio) e vibração.
- **Tela sempre ligada (Wake Lock)** durante o treino, em navegadores compatíveis, com reaquisição automática ao voltar para a aba e opção de desligar.
- **Treino ativo persistido:** recarregou a página no meio do treino? Ele é retomado de onde parou.
- **Histórico de treinos:** duração, séries concluídas, volume total e exercícios realizados.

### Gamificação integrada ao treino real

- **Cada série concluída** rende +5 XP e avança a missão diária "Consistência" (5 séries). Desmarcar e marcar de novo não duplica XP.
- **Finalizar treino** rende +50 XP (+20 XP de bônus de sequência no primeiro treino do dia), mantém a **sequência (streak)**, avança as missões "Treine Hoje" e "Semana Produtiva" e desbloqueia conquistas.
- **Recorde pessoal** rende +100 XP e avança a missão semanal "Quebre Recordes".
- **Painel do caçador:** nível, rank (F a S), XP, atributos, sequência, missões diárias/semanais com reset automático e conquistas.
- **Sincronização de ficha** (texto no app; o parser também aceita CSV, JSON e befit) rende +10 XP e conclui a missão diária "Sincronizar Ficha" (+20 XP).

### Backup e PWA

- **Backup unificado JSON (v3):** progresso, missões, conquistas, histórico de treinos, treino ativo, exercícios personalizados, rotinas e preferências. Backups antigos (só gamificação, v2) continuam importáveis.
- **PWA** instalável com atualização automática (`vite-plugin-pwa`, `registerType: 'autoUpdate'`), manifest e service worker; `frontend/vercel.json` define `no-cache` para `index.html` e `sw.js`.
- **Funciona offline** depois de carregado, sem backend obrigatório.

## Executar localmente

### Frontend (React + Vite + TypeScript)

Requisitos: Node.js 20+ (ou Bun). Com npm:

```bash
cd frontend
npm install
npm run dev
```

Acesse http://localhost:5173.

Testes, tipos e build:

```bash
cd frontend
npm test          # Vitest (41 testes das funções puras de treino: histórico, 1RM, progressão e sessão)
npm run typecheck
npm run build
npm run preview
```

Com Bun: `bun install`, `bun run dev`, `bun run test`, `bun run typecheck`, `bun run build`.

### Backend (FastAPI, opcional)

Não é necessário para o app funcionar; existe apenas como base para integrações futuras.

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
├── LICENSE                     # MIT (c) 2026 NickContador
├── .github/workflows/
│   ├── pages.yml               # build + deploy do app no GitHub Pages
│   └── release.yml             # gera ascend-fit-web.zip e publica na Release
├── frontend/
│   ├── .env.example            # variáveis opcionais para sincronização em nuvem
│   ├── firestore.rules         # regras de exemplo para integração futura
│   ├── public/                 # favicon.svg (ícone PWA)
│   ├── src/
│   │   ├── main.tsx            # App integrada (landing, treino, gamificação, backup)
│   │   ├── styles.css
│   │   ├── components/         # WorkoutSession, ExercisePicker, RestTimer, WorkoutHistory, HunterPanel, MissionCard
│   │   ├── fitness/            # lógica pura + store de treinos (types, catalog, onerm, history, progression, workout, store, id, wakelock, sound) e testes Vitest
│   │   ├── gamification/       # store Zustand (persist), tipos, ranks/XP e storageKey (escopo/migração)
│   │   ├── services/           # cloudSync opcional (stub)
│   │   └── academy_sync/       # parser/merge de ficha (texto/CSV/JSON/befit)
│   ├── index.html
│   ├── vite.config.ts          # Vite + PWA (autoUpdate) + base configurável (VITE_BASE)
│   └── vercel.json             # SPA rewrite + headers no-cache para SW/HTML
├── backend/                    # FastAPI mínimo (opcional)
└── docs/integracao.md          # notas de integração dos módulos
```

## Dados e privacidade

- O progresso de gamificação fica em `ascend-fit-gamification:v2:<guest|uid>` e os treinos em `ascend-fit-fitness:v1:<guest|uid>` no `localStorage`. **Não há conta/login obrigatório** (escopo `guest`).
- Migração automática: dados legados da chave antiga de gamificação são migrados para o escopo `guest` sem perda; o schema de gamificação v2 foi preservado.
- Use **Exportar backup** para guardar/restaurar tudo (funciona offline, sem servidor).
- Atualizações do PWA não apagam o `localStorage`; limpar dados do site/apagar o navegador pode apagar o progresso local — por isso o backup é recomendado.
- **Nenhum dado de treino ou progresso sai do dispositivo:** não há telemetria nem backend obrigatório. A sincronização em nuvem é apenas um ponto de integração opcional (`frontend/.env.example`, `frontend/firestore.rules`, `frontend/src/services/cloudSync.ts`); a página carrega fontes do Google Fonts na primeira visita.

## Deploy

- **GitHub Pages (automático):** o workflow `.github/workflows/pages.yml` publica a cada push em `main` usando `VITE_BASE=/Solo_Leveling_Fit/`. Basta habilitar Pages com origem **GitHub Actions** nas configurações do repositório.
- **Release (download):** publique uma tag `v*` (ex.: `git tag v0.2.0 && git push origin v0.2.0`) para o workflow `release.yml` gerar e anexar `ascend-fit-web.zip` à Release. Também pode ser disparado manualmente em Actions informando a tag.
- **Vercel:** importe o repositório com **Root Directory = `frontend`**; Build command `npm run build`; Output `dist`. O `vercel.json` já inclui rewrite de SPA e no-cache para `sw.js`/`index.html`.

## Próximos passos (roadmap)

- Fase 3: estatísticas avançadas (gráficos de evolução, heatmap de consistência, 1RM na UI).
- Fase 4: importadores de planilhas (FitNotes/Strong/Hevy), peso corporal e compartilhamento de rotina.
- Fase 5: lembretes, temas/i18n e empacotamento mobile (Capacitor).
- Apoio da comunidade/PIX: adiado para uma etapa futura.

## Licença

[MIT](./LICENSE) © 2026 NickContador. Feito com inspiração em ideias de apps fitness open source; todo o código deste repositório foi escrito/adaptado para a arquitetura local-first do Ascend Fit.
