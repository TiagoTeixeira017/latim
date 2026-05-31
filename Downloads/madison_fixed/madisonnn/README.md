# CirurgIA — Bloco Operatório

Sistema de agendamento de cirurgias com optimizador MILP.

## Estrutura

```
mad/
├── backend/
│   ├── docker-compose.yml      # PostgreSQL
│   ├── backend/                # Node.js/Express API
│   │   ├── prisma/             # Schema e migrações
│   │   └── src/                # Código TypeScript
│   └── optimizer/              # Python MILP microservice
│       ├── main.py             # FastAPI app
│       ├── scheduler.py        # Modelo MILP (PuLP/CBC)
│       ├── db.py               # Acesso à BD
│       ├── models.py           # Dataclasses
│       └── requirements.txt
└── frontend/                   # Angular 18 + PrimeNG
    └── src/
```

## Setup completo

### 1. Base de dados (PostgreSQL via Docker)

```bash
cd mad/backend
docker compose up -d
```

Aguarda o container ficar healthy (≈ 10 s).

### 2. Backend Node.js

```bash
cd mad/backend/backend

# Instalar dependências
npm install

# Criar ficheiro .env (se não existir)
echo 'DATABASE_URL="postgresql://oruser:orpass@localhost:5432/ordb"' > .env
echo 'OPTIMIZER_URL="http://localhost:8000"' >> .env
echo 'PORT=3000' >> .env

# Gerar cliente Prisma + aplicar migrações + seed
npx prisma generate
npx prisma migrate deploy
npx ts-node prisma/seed.ts

# Arrancar em modo desenvolvimento
npm run dev
```

A API fica disponível em http://localhost:3000/api

### 3. Optimizer Python (MILP)

```bash
cd mad/backend/optimizer

# Criar e activar virtual environment
python -m venv .venv
# Windows:
.venv\Scripts\activate
# Linux/macOS:
source .venv/bin/activate

# Instalar dependências
pip install -r requirements.txt

# Criar ficheiro .env (se não existir)
echo 'DATABASE_URL="postgresql://oruser:orpass@localhost:5432/ordb"' > .env

# Arrancar
python main.py
```

O optimizer fica disponível em http://localhost:8000
Documentação Swagger: http://localhost:8000/docs

### 4. Frontend Angular

```bash
cd mad/frontend

npm install
npm start
```

A aplicação fica disponível em http://localhost:4200

## Funcionamento do MILP

O optimizer usa **PuLP/CBC** para resolver um modelo de Programação Linear Inteira Mista:

- **Variáveis**: tempo de início (contínuo), atribuição médico/sala (binária), precedência entre pares (binária)
- **Objectivo**: minimizar tempos de início ponderados por prioridade clínica (urgentes >> electivas)
- **Restrições**: sem sobreposição de salas/médicos, gap de limpeza de 20 min entre cirurgias na mesma sala, cirurgias fixadas não são movidas, horizonte de 14 dias
- **Solver**: CBC com limite de 60 s e gap de optimalidade de 5%

O optimizer é invocado automaticamente após cada criação/edição/remoção de cirurgia (fire-and-forget).
