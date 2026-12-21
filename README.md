# Ascend Fit

Uma experiência fitness gamificada, inspirada na intensidade visual de animes de progressão de poder. O protótipo apresenta uma central de evolução pessoal para web, celular e tablet, com missões, XP, sequências e treinos por objetivo.

## Prompt de produto

> Crie um aplicativo multiplataforma de exercícios físicos para academia, web e dispositivos móveis/tablets, chamado **Ascend Fit**. A experiência deve transformar a rotina de treino em uma jornada de evolução: cada usuário é um “caçador” que recebe missões diárias, ganha XP ao concluir treinos, sobe de nível, mantém sequências e desbloqueia novos desafios. Use uma interface escura, premium e energética, com detalhes em violeta elétrico e ciano, painéis translúcidos, tipografia forte e microinterações sutis. Evite usar personagens, nomes, símbolos ou ativos protegidos de franquias existentes; capture apenas a sensação original de evolução, disciplina e conquista.
>
> O produto precisa oferecer plano de treino personalizado por IA, treinos rápidos e dinâmicos, biblioteca de exercícios com instruções, análise de evolução, metas e avaliações, treinos especiais e sincronização com wearables. Estruture as telas para funcionar bem em desktop, mobile, tablet e displays compactos de casa inteligente. A tela inicial deve destacar: nível atual, XP, sequência, rank, missão principal do dia, recompensa em XP, indicadores de duração/calorias/exercícios e uma seleção de treinos. Inclua CTAs claros para iniciar uma missão, acompanhar o progresso e descobrir a biblioteca. Priorize acessibilidade, linguagem em português do Brasil, leitura rápida e componentes responsivos.

## Executar localmente

### Frontend (React + Vite)

```bash
cd frontend
bun install
bun run dev
```

Acesse http://localhost:5173.

Para gerar build de produção:

```bash
cd frontend
bun run build
```

### Backend (FastAPI)

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

A API sobe em http://localhost:8000 (`/health` para verificação).

## Estrutura

```
Solo_Leveling_Fit/
├── frontend/                ← React + Vite (landing + módulos de gamificação)
│   ├── src/
│   │   ├── main.jsx         ← App (landing)
│   │   ├── styles.css
│   │   ├── gamification/    ← XP, níveis, ranks, missões (Zustand + persist)
│   │   ├── academy_sync/    ← Parser da ficha da academia (texto/CSV/JSON)
│   │   └── components/      ← HunterPanel, MissionCard
│   ├── index.html
│   └── package.json
├── backend/                 ← FastAPI (base mínima)
│   ├── main.py
│   ├── database.py
│   └── requirements.txt
├── docs/                    ← Notas de integração
└── README.md
```

## Módulos

- **Gamificação (`frontend/src/gamification/`)**: estado do caçador (nível, XP, atributos), missões diárias/semanais, conquistas e persistência local.
- **Sincronização de ficha (`frontend/src/academy_sync/`)**: parser de ficha em texto/CSV/JSON e merge preservando cargas definidas pelo usuário.
- **Componentes (`frontend/src/components/`)**: painéis de perfil do caçador e cards de missão prontos para integração na UI.
