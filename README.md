# Truth Search

Truth Search is a local-first Christian research document search tool. The long-term goal is source-based retrieval across private research documents, with clear citations and context for every result.

This repository is currently at **Checkpoint 1: project scaffold**. It has the monorepo shape, a minimal frontend, a minimal backend, a shared Zod contract package, and local Postgres infrastructure configuration. It does not yet include database schema, migrations, ingestion, search, document views, authentication, semantic search, or AI summaries.

## What Exists Now

- `apps/web`: Vite + React + TypeScript frontend with a calm placeholder search screen.
- `apps/api`: Fastify + TypeScript backend with `GET /health`.
- `packages/shared`: shared Zod schemas and TypeScript types.
- `infra/docker-compose.yml`: local Postgres image with pgvector support.
- `data/documents`: future source folder for Markdown/text imports. Existing files in this folder are left as local document data.
- `data/raw-documents`: raw sample PDFs. These are user data and should not be changed by scaffold work.

## Requirements

- Node.js 20 or newer
- npm
- Docker Desktop or another Docker-compatible runtime

## Setup

Install dependencies:

```bash
npm install
```

Start local Postgres when database work begins:

```bash
npm run compose:up
```

Stop local Postgres:

```bash
npm run compose:down
```

Start the backend:

```bash
npm run dev:api
```

The API listens on `http://localhost:3001` by default. Health check:

```bash
curl http://localhost:3001/health
```

Start the frontend:

```bash
npm run dev:web
```

The web app listens on the port Vite prints in the terminal, usually `http://localhost:5173`.

## Environment Files

Copy the examples when you need local overrides:

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
```

The frontend does not connect directly to the database. Backend services will own database access, ingestion, chunking, search, embeddings, and future auth.

## Checkpoint Roadmap

1. **Project scaffold**: monorepo, Vite frontend, Fastify backend, shared schemas, Docker Compose, README.
2. **Database schema**: add Drizzle ORM, documents/chunks tables, pgvector extension, migrations, and backend database verification.
3. **Basic document import**: read `.txt` and `.md` files from `data/documents`, split them into chunks, and store them.
4. **Keyword search**: add PostgreSQL full-text search and return source-aware result cards.
5. **Document and chunk views**: list documents, show document details, and show full chunk context.
6. **Semantic search preparation**: add embedding vector support and an `EmbeddingService` boundary.
7. **Hybrid search**: combine keyword and semantic scores in readable ranking logic.

## Current Verification

Use these commands after installing dependencies:

```bash
npm run typecheck
npm run build
```

Checkpoint 2 should add the Drizzle setup, migration scripts, and actual database connectivity.
