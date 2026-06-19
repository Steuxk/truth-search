# AGENTS.md

## Project Context

Truth Search is a local-first Christian research document search tool. It is a source-based retrieval app, not a chatbot-first product. The core promise is that search results point back to imported source chunks with document context.

Read these files first:

- `README.md`
- `PROJECT_OVERVIEW.md`
- `apps/api/src/db/schema.ts`
- `packages/shared/src/index.ts`

## Current State

The MVP checkpoint sequence is implemented through Checkpoint 7:

1. Project scaffold
2. Database schema
3. Basic Markdown/text import
4. Keyword search
5. Document and chunk views
6. Semantic-search preparation
7. Hybrid search

Main implemented surfaces:

- Frontend: `apps/web`
- Backend: `apps/api`
- Shared Zod contracts/types: `packages/shared`
- Local Postgres/pgvector compose file: `infra/docker-compose.yml`
- Drizzle migrations: `apps/api/drizzle`

## Known Blocker

Docker was not available in the previous session, so the full DB-backed integration flow has not been run yet. Once Docker Desktop or another Docker-compatible runtime is installed and visible on `PATH`, run:

```bash
cp apps/api/.env.example apps/api/.env
npm run compose:up
npm run db:migrate
npm run import:documents
npm run reindex:embeddings
npm run dev:api
curl "http://localhost:3001/search?q=foot%20washing"
```

Then start the frontend:

```bash
npm run dev:web
```

## Verification Known To Pass Without Docker

These checks passed in the previous session:

```bash
npm run typecheck
npm run build
npm run db:generate
npm run embedding:smoke
```

Note: `tsx` scripts may need to run outside the managed sandbox because `tsx` opens an IPC pipe. This affected commands such as `npm run embedding:smoke`, `npm run import:documents`, and dev-server scripts.

## Important Constraints

- Do not add chatbot behavior or AI-generated theological answers.
- Do not let the frontend access the database directly.
- Keep backend inputs validated with Zod.
- Keep admin actions under `/admin`.
- Treat files under `data/` as user/sample data. Do not delete or rewrite them unless explicitly asked.
- `data/raw-documents` contains raw PDFs. PDF/DOCX import is intentionally not implemented yet.
- Preserve source traceability in UI and API responses.
- Keep implementation beginner-friendly and boring.

## Git And Worktree Notes

- Do not revert user changes.
- At handoff, `PROJECT_OVERVIEW.md` and `data/` may be untracked local context/sample data.
- Check `git status --short --branch` before editing. If unrelated files are dirty, leave them alone.
- Commit at sane savepoints when making substantive code changes.

## Likely Next Work

After Docker/Postgres is available:

- Run the full integration sweep listed above.
- Fix any migration/import/search issues found against real Postgres.
- Manually verify the frontend search, document list, document detail, and chunk context flows.
- Consider replacing the placeholder embedding provider with a real local or hosted embedding provider behind the existing `EmbeddingService` boundary.
- Consider adding PDF/DOCX ingestion only after the text/Markdown workflow is verified.
