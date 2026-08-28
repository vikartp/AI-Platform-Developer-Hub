# AI Platform Developer Hub

A Docker-orchestrated suite of tools for experimenting with LLMs, evaluating prompts, and observing AI infrastructure metrics in real-time.

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Docker Compose                        │
│                                                         │
│  ┌──────────┐  ┌──────────────┐  ┌───────────────────┐ │
│  │ Frontend  │  │  AI Service  │  │  Observability    │ │
│  │ React     │──│  FastAPI     │──│  Service          │ │
│  │ :5173     │  │  :8000       │  │  Express :3001    │ │
│  └──────────┘  └──────┬───────┘  └────────┬──────────┘ │
│                       │                    │            │
│                ┌──────┴───────┐  ┌────────┴──────────┐ │
│                │  PostgreSQL  │  │     MongoDB        │ │
│                │  :5432       │  │     :27017         │ │
│                └──────────────┘  └───────────────────┘  │
└─────────────────────────────────────────────────────────┘
                        │
                ┌───────┴───────┐
                │ OpenAI-Compat │
                │ LLM API       │
                │ (OpenRouter/  │
                │  LiteLLM)     │
                └───────────────┘
```

## Tech Stack

| Service | Tech | Database | Purpose |
|---------|------|----------|---------|
| **Frontend** | React + Vite | — | Prompt Playground & Observability Dashboard |
| **AI Service** | Python FastAPI | PostgreSQL | LLM execution, prompt management, evaluations |
| **Observability Service** | Node.js Express + Socket.io | MongoDB | Metrics ingestion, aggregation, real-time streaming |

## Quick Start

### 1. Configure Environment

```bash
cp .env.example .env
# Edit .env with your LLM API key and base URL
```

### 2. Start All Services

```bash
docker-compose up --build
```

### 3. Access the Application

- **Frontend**: http://localhost:5173
- **AI Service (Swagger)**: http://localhost:8000/docs
- **Observability API**: http://localhost:3001

## Configuration

All services are configured via the `.env` file:

| Variable | Description | Example |
|----------|-------------|---------|
| `LLM_API_KEY` | Your API key for the LLM provider | `sk-...` |
| `LLM_BASE_URL` | OpenAI-compatible API base URL | `https://openrouter.ai/api/v1` |
| `LLM_DEFAULT_MODEL` | Default model to use | `openai/gpt-4o-mini` |

## Features

### Prompt Playground
- Create and save prompt templates
- Configure system/user prompts, model, temperature, max tokens
- Execute against any OpenAI-compatible API
- Run LLM-based evaluations (relevance, coherence, helpfulness)

### Observability Dashboard
- Real-time metrics: request volume, latency, token usage, error rates
- Interactive charts (Recharts): area, bar, pie
- Live log streaming via WebSocket (Socket.io)
- Model breakdown and status distribution

### Execution History
- Browse all past executions
- View detailed request/response pairs
- Review evaluation scores
