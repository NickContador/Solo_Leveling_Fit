# Solo Legends Fit (Ascend Fit)

Aplicação fitness gamificada (web, mobile e tablet) **100% gratuita, sem anúncios e open source (MIT)**. O visual e a experiência do **Solo Legends Fit (Google AI Studio)** são o padrão deste repositório, integrados ao núcleo local-first do **Ascend Fit** e à sincronização de dados entre os dois formatos.

## Usar e baixar

- **App online (PWA instalável, atualização automática):** https://nickcontador.github.io/Solo_Leveling_Fit/
- **Download direto (zip pronto):** https://github.com/NickContador/Solo_Leveling_Fit/releases/latest
- **Código-fonte:** https://github.com/NickContador/Solo_Leveling_Fit

O app pode ser instalado no celular ou desktop pelo navegador (Adicionar à tela inicial / Instalar app). As atualizações são aplicadas automaticamente pelo service worker **sem apagar os dados salvos**.

Para usar o zip offline: baixe `ascend-fit-web.zip`, descompacte e publique a pasta `dist` em qualquer hospedagem estática ou rode localmente:

```bash
cd dist
python3 -m http.server 8080
# abra http://localhost:8080
```

## Gratuito e open source

- **Licença MIT** (veja [`LICENSE`](./LICENSE)): use, estude, modifique e distribua mantendo o crédito.
- **Sem paywall, assinatura, login obrigatório ou anúncios** — todos os recursos estão liberados.
- **Local-first:** funciona offline e sem backend; a sincronização em nuvem com Firebase/Google é opcional.
- Qualquer hospedagem estática gratuita serve (GitHub Pages, Vercel, Netlify, Cloudflare Pages).

## O que está implementado

### Treino profissional (design AI Studio + núcleo Ascend Fit)

- **Logger ao vivo:** registro série a série com carga, repetições, RPE, referência do treino anterior e cronômetro de descanso com áudio (Web Audio API).
- **Rotinas e divisões:** PPL (ABC), ABCD, Upper/Lower, treino livre e rotinas personalizadas; biblioteca com 60+ exercícios (catálogo do AI Studio + 69 exercícios do Ascend Fit) com busca, filtros e exercícios personalizados.
- **Progressão e PR:** progressão automática (linear, dupla, por tempo e manual), deload, detecção de recordes pessoais e **Calculadora de 1RM** (Epley/Brzycki/Lombardi).
- **Acompanhamento:** histórico de sessões, volume levantado, gráficos de evolução (`Recharts`) e **Medidas Corporais** (peso, gordura e circunferências).
- **Ficha da academia:** sincronização/importação de ficha (texto, CSV, JSON, befit), `ficha_cacador.json` e script `ficha_cacador.py` para uso no terminal.
- **PWA e comodidades:** Wake Lock, treino ativo persistido, modo offline, notificações e exportação de relatório em PDF.

### Sistema Hunter RPG

- **XP, níveis, ranks (E–S) e atributos:** Força, Resistência, Agilidade, Disciplina, Vitalidade e Hacking; `RankBadge` com cores e molduras personalizáveis desbloqueadas por nível.
- **Missões e conquistas** do núcleo Ascend Fit integradas ao progresso do caçador, com reset diário/semanal automático.
- **Conteúdo do AI Studio:** Shadow Quests, Shadow Extraction e Exército de Sombras, Duelos de Rank contra *Shadow Ghosts*, Arena PvP simulada, Hunter Bestiary (desafios de cibersegurança/CTF) e bônus passivo de XP.

### Sincronização de dados (os dois bancos unificados)

O app mantém os dados do **AI Studio** (`solo_legends_jogador_v3`) e do **Ascend Fit** (`ascend-fit-gamification:v2:<guest|uid>` e `ascend-fit-fitness:v1:<guest|uid>`) sincronizados em via dupla através de `src/services/ascendBridge.ts`:

- **Ao abrir:** se existirem dados `ascend-fit-*`, eles são migrados automaticamente para o estado do novo visual (nível, XP, atributos, missões, conquistas, histórico de treinos, rotinas, PRs e exercícios personalizados) **sem perder progresso e sem injetar dados de demonstração**.
- **Ao usar o app:** cada alteração é espelhada de volta nas chaves `ascend-fit-*`, mantendo compatibilidade com o app antigo e com o backup v3.
- **Login Google / Firebase (opcional):** ao autenticar, o escopo das chaves locais passa a ser o UID do usuário e o estado é sincronizado com o Firestore (`usuarios/{uid}`), com resolução de conflito por revisão e fila offline. O login não é obrigatório.
- **Backup único JSON (v3):** em *Ajustes → Backup & Restauração*, o botão **EXPORTAR BACKUP TOTAL** gera um arquivo compatível com o backup `ascend-fit-backup` v3 **e** com o estado `solo_legends_*`; **IMPORTAR & APLICAR BACKUP** aceita os dois formatos, backups legados e `ficha_cacador.json`.

## Executar localmente

### Frontend (React 19 + Vite 6 + Tailwind 4 + TypeScript)

Requisitos: Node.js 22+.

```bash
cd frontend
npm install
npm run dev
```

Acesse http://localhost:3000.

Testes, tipos e build:

```bash
cd frontend
npm test          # Vitest (79 testes: ponte de dados, treino, 1RM, progressão, sync, perfis de tela)
npm run typecheck
npm run build
VITE_BASE=/Solo_Leveling_Fit/ npm run build   # build para GitHub Pages
npm run preview
```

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
│   ├── pages.yml               # testes + build + deploy no GitHub Pages
│   └── release.yml             # gera ascend-fit-web.zip e publica na Release
├── frontend/
│   ├── .env.example            # notas de configuração
│   ├── firebase-applet-config.json  # config web pública do Firebase (AI Studio)
│   ├── firestore.rules         # regras por usuário (email verificado)
│   ├── public/                 # ícones PWA, ficha_cacador.py e 404.html (SPA)
│   ├── src/
│   │   ├── App.tsx, main.tsx, index.css   # layout e identidade visual padrão
│   │   ├── components/         # 28 views/componentes do AI Studio
│   │   ├── context/            # AuthContext + JogadorContext (estado central)
│   │   ├── ascend-core/        # núcleo local-first (fitness, gamification, academy_sync) + testes
│   │   ├── services/           # ascendBridge, Firebase, syncService, persistência
│   │   ├── data/, utils/, hooks/, types.ts
│   ├── vite.config.ts          # Vite + Tailwind + PWA + base configurável (VITE_BASE)
│   └── vercel.json             # SPA rewrite + headers no-cache para SW/HTML
├── backend/                    # FastAPI mínimo (opcional)
└── docs/integracao.md          # notas de integração dos módulos
```

## Dados e privacidade

- **Modo local (padrão):** progresso em `solo_legends_jogador_v3` e espelho em `ascend-fit-gamification:v2:*` / `ascend-fit-fitness:v1:*` no `localStorage`; sem login obrigatório. Dados legados v1/v2 do AI Studio e do Ascend Fit são migrados automaticamente.
- **Modo nuvem (opcional):** login Google + Firestore sob `usuarios/{uid}`, com regras que exigem `request.auth.uid == userId` e e-mail verificado. A chave `apiKey` do `firebase-applet-config.json` é uma chave **pública de cliente Web** — a proteção dos dados é feita pelas `firestore.rules` (publique-as antes de usar em produção). Nunca commite tokens privados ou credenciais de serviço.
- Exporte o **Backup Total** regularmente: atualizações do PWA não apagam o `localStorage`, mas limpar os dados do navegador apaga o progresso local.
- Nenhum dado de treino é vendido ou enviado a telemetria; a página carrega fontes do Google Fonts na primeira visita (cacheadas pelo service worker).

## Deploy

- **GitHub Pages (automático):** o workflow `.github/workflows/pages.yml` publica a cada push em `main` usando `VITE_BASE=/Solo_Leveling_Fit/`. Basta habilitar Pages com origem **GitHub Actions** nas configurações do repositório. Rotas profundas são suportadas por `public/404.html`.
- **Release (download):** publique uma tag `v*` (ex.: `git tag v0.3.0 && git push origin v0.3.0`) para o workflow `release.yml` gerar e anexar `ascend-fit-web.zip` à Release. Também pode ser disparado manualmente em Actions informando a tag.
- **Vercel:** importe o repositório com **Root Directory = `frontend`**; Build command `npm run build`; Output `dist`. O `vercel.json` já inclui rewrite de SPA e no-cache para `sw.js`/`index.html`.

## Licença

[MIT](./LICENSE) © 2026 NickContador. Visual e recursos baseados no Solo Legends Fit (AI Studio), integrados à arquitetura local-first do Ascend Fit.
