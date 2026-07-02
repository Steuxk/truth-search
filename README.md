# Truth Search

Truth Search is a local-first Christian research document search tool. The long-term goal is source-based retrieval across private research documents, with clear citations and context for every result.

This repository is currently at **Checkpoint 7: hybrid search**. It has the monorepo shape, a Vite frontend, a Fastify backend, a shared Zod contract package, local Postgres infrastructure configuration, Drizzle ORM setup, local Markdown/text import, PostgreSQL full-text keyword search, source-oriented document/chunk browsing, placeholder embedding generation, and hybrid keyword/semantic ranking. It does not include authentication, chatbot behavior, or AI summaries.

## What Exists Now

- `apps/web`: Vite + React + TypeScript frontend with calm source-oriented search, document, and chunk context views.
- `apps/api`: Fastify + TypeScript backend with `GET /health`, `POST /admin/import-documents`, `POST /admin/reindex`, `GET /search`, `GET /documents`, `GET /documents/:id`, `GET /chunks/:id`, database connectivity, document import code, embedding code, and hybrid search ranking.
- `apps/api/src/db/schema.ts`: Drizzle schema for `documents` and `chunks`.
- `apps/api/drizzle`: SQL migrations for the local Postgres database.
- `packages/shared`: shared Zod schemas and TypeScript types.
- `infra/docker-compose.yml`: local Postgres image with pgvector support.
- `data/documents`: source folder for Markdown/text imports. Existing files in this folder are left as local document data.
- `data/raw-documents`: raw sample PDFs. These are user data and should not be changed by scaffold work.

## Handoff Status

The planned MVP checkpoints are implemented through Checkpoint 7. The remaining work is mostly verification and polish:

- Docker/Postgres integration has not been run in this environment because Docker was not available on `PATH`.
- TypeScript checks, production builds, Drizzle schema drift checks, route validation checks, and the placeholder embedding smoke test have passed.
- `PROJECT_OVERVIEW.md` and `data/` are local context/sample data and may remain untracked.
- A later session should run the full integration sweep after Docker Desktop or another Docker-compatible runtime is installed.

Recommended integration sweep:

```bash
cp apps/api/.env.example apps/api/.env
npm run compose:up
npm run db:migrate
npm run import:documents
npm run reindex:embeddings
npm run dev:api
curl "http://localhost:3001/search?q=foot%20washing"
```

## Requirements

- Node.js 20 or newer
- npm
- Docker Desktop or another Docker-compatible runtime

## Setup

Install dependencies:

```bash
npm install
```

Copy the API environment example so the backend can read `DATABASE_URL`:

```bash
cp apps/api/.env.example apps/api/.env
```

Start local Postgres when database work begins:

```bash
npm run compose:up
```

Run database migrations:

```bash
npm run db:migrate
```

By default, Drizzle uses the local Docker database URL from `apps/api/.env.example`. You can also override it for one command:

```bash
DATABASE_URL=postgres://truth_search:truth_search@localhost:5432/truth_search npm run db:migrate
```

Stop local Postgres:

```bash
npm run compose:down
```

## Import Documents

Checkpoint 3 imports plain text and Markdown files from `data/documents`.

Supported files:

- `.md`
- `.txt`

The importer reads files recursively, so nested folders such as `data/documents/USGA-TRC/TR002.md` work. It stores one `documents` row per source file and replaces that document's `chunks` rows on re-import, which keeps local development imports from duplicating chunks.

Add local source files:

```bash
mkdir -p data/documents
```

Then copy or create `.md` and `.txt` files under `data/documents`. Raw PDFs in `data/raw-documents` are not imported yet.

Start Postgres and run migrations before importing:

```bash
npm run compose:up
npm run db:migrate
```

Run the local import command:

```bash
npm run import:documents
```

The command prints each imported file and its chunk count, then prints a JSON summary.

You can also start the backend and call the admin endpoint:

```bash
curl -X POST http://localhost:3001/admin/import-documents
```

If your documents live somewhere else, set `DOCUMENTS_DIR` for the command or backend:

```bash
DOCUMENTS_DIR=/absolute/path/to/documents npm run import:documents
```

## Staged TRC Meeting-Minutes Ingestion

The USGA TRC meeting-minutes PDF uses a staged, profile-based ingestion flow. This keeps parser output reviewable before anything is imported into Postgres.

Current profile:

- `trc_meeting_minutes`

Processed stage folders:

- `data/processed/extracted`
- `data/processed/cleaned`
- `data/processed/parsed`
- `data/processed/review`
- `data/processed/approved`
- `data/processed/imported`

Run extraction staging, cleanup, parsing, and review generation:

```bash
npm run ingest:trc
```

Or run individual stages:

```bash
npm run ingest:trc:extract
npm run ingest:trc:parse
npm run ingest:trc:review
```

The review stage writes:

```bash
data/processed/review/1988-2025-USGA-TRC-Meeting-Minutes-English.review.json
data/processed/review/1988-2025-USGA-TRC-Meeting-Minutes-English.review.md
```

Review these files before importing. For file-based approval, copy the reviewed JSON into `data/processed/approved/` using the same file name. If no approved file exists, the import command reads the review file directly.

Import approved/reviewed TRC units into Postgres:

```bash
npm run import:approved
```

The TRC import stores one `documents` row for the original PDF and imports proposal units as searchable chunks. Each chunk keeps proposal text intact by default and stores metadata such as profile, unit id, meeting details, proposal details, page range, and chunk part information. Re-running the import replaces chunks for the same source document instead of duplicating them.

## Staged IA TRC Resolutions Ingestion

The IA TRC resolutions PDF uses the same staged review pattern with a separate profile:

```bash
npm run ingest:ia-trc-resolutions
```

The review stage writes:

```bash
data/processed/review/IA-TRC-Resolutions-English-2025-Edition.review.json
data/processed/review/IA-TRC-Resolutions-English-2025-Edition.review.md
```

Import the IA review file by passing it to the approved-import command:

```bash
INGESTION_REVIEW_JSON_PATH=data/processed/review/IA-TRC-Resolutions-English-2025-Edition.review.json npm run import:approved
```

The IA profile groups the handbook into section summaries and imports each numbered resolution unit as a searchable chunk with IA official-source metadata.

## Staged Offering and Feast Ingestion

`data/raw-documents/offering_feast.md` is kept as the canonical source file. The ingestion pipeline reads the Markdown file, parses the outline into content units, and writes lightweight review artifacts before import:

```bash
npm run ingest:offering-feast
```

The review stage writes:

```bash
data/processed/review/Offering-and-Feast.review.json
data/processed/review/Offering-and-Feast.review.md
```

The parser stores one document named `Offering and Feast` and splits the Markdown source into source-traceable chunks such as `Burnt Offering`, `Passover`, and the remaining offering/feast outline sections. Each chunk keeps `source_label` and `source_line` as `Offering and Feast, IA site`.

Import the reviewed Offering and Feast chunks into Postgres:

```bash
npm run import:offering-feast
```

## IA / tjc.org Article Import

Text-like IA website source files can be imported from:

```bash
data/raw-documents/IA website materials
```

Supported file types for this profile are Markdown, plain text, and simple HTML:

- `.md`
- `.txt`
- `.html`
- `.htm`

Run the import after Postgres is running and migrations have been applied:

```bash
npm run import:tjc-org
```

## Download TJC Bible Study Guide HTML

TJC Bible Study Guide table-of-contents pages can be downloaded into raw documents for a later HTML-to-Markdown processing step:

```bash
npm run download:bsg-guide -- --guide genesis
npm run download:bsg-guide -- --guide matthew
```

By default, files are written to:

```bash
data/raw-documents/tjc-bsg-guides/<guide-slug>
```

Each guide folder includes ordered HTML files and a `manifest.json` with the original URL, title, order, and source filename for every downloaded page. Use `--dry-run` to preview the TOC links without writing files.

Set `TJC_ORG_ARTICLES_DIR=/absolute/path/to/articles` to import from another folder. Imported chunks are marked with official source metadata such as `source_type: ia_official`, `source_name: tjc.org`, and `source_priority: official`. Re-running the import replaces chunks for the same source file instead of duplicating them.

Start the backend:

```bash
npm run dev:api
```

The API listens on `http://localhost:3001` by default. Health check:

```bash
curl http://localhost:3001/health
```

The health response includes a `database` field. When Postgres is running, migrations have been applied, and `DATABASE_URL` is set, it should show `"status": "ok"`.

Start the frontend:

```bash
npm run dev:web
```

The web app listens on the port Vite prints in the terminal, usually `http://localhost:5173`.

## Hybrid Search

Checkpoint 7 keeps `GET /search?q=...` as the normal frontend search flow, but ranks results with a readable hybrid score when embeddings are available. The backend validates search query parameters with Zod, searches the database, ranks matching chunks, and returns source-aware result cards to the frontend.

The searchable chunk fields are:

- `chunks.heading`
- `chunks.topic`
- `chunks.keywords`
- `chunks.chunk_text`

The search query also includes useful document metadata such as document title, description, and source file name when ranking keyword results. The migration adds a simple GIN index named `chunks_keyword_search_idx` for the chunk-owned full-text fields. This keeps the index understandable and avoids trigger-based search-vector maintenance.

Hybrid ranking uses two candidate sets:

- keyword candidates from PostgreSQL full-text search
- semantic candidates from pgvector distance when a chunk has an embedding

The combined score is intentionally simple and easy to tune:

- keyword score weight: `0.65`
- semantic score weight: `0.35`
- chunks without embeddings receive a semantic score of `0`

The current semantic score uses the local deterministic placeholder embedding provider. It is useful for exercising the vector search path, but it is not a high-quality semantic model and should not be treated as theological interpretation or generated analysis.

Run migrations, import documents, and populate embeddings:

```bash
npm run compose:up
npm run db:migrate
npm run import:documents
npm run reindex:embeddings
```

Then start the backend and call the search endpoint:

```bash
npm run dev:api
curl "http://localhost:3001/search?q=foot%20washing"
```

The response includes each result's chunk id, document id, heading/topic, document title, document type, date when available, excerpt, source file name, matched keywords when available, combined rank score, keyword score, semantic score, match source, and a short score explanation.

If you have imported documents but have not run `npm run reindex:embeddings` yet, search still works. Keyword matches continue to rank and return normally, while semantic score fields show that no stored embedding contributed.

The frontend calls the backend REST endpoint through `VITE_API_BASE_URL`, which defaults to `http://localhost:3001` in `apps/web/.env.example`. It never connects directly to Postgres.

Search result cards include an **Open source context** button. This opens the full stored chunk, source document metadata, and nearby previous/next chunks when available. The text shown there is imported source material, not generated commentary.

## Embeddings And Reindexing

Checkpoint 6 added the backend code needed to generate and store chunk embeddings. Checkpoint 7 uses those stored embeddings as one part of hybrid search.

The API has an `EmbeddingService` boundary:

- `embedText(text: string): Promise<number[]>`
- `embedBatch(texts: string[]): Promise<number[][]>`

Provider selection is controlled by `EMBEDDING_PROVIDER`. The current supported provider is:

- `placeholder`: a local deterministic development provider that hashes words into a normalized 384-dimensional vector.

The placeholder provider is intentionally not a high-quality semantic model. It exists so the embedding/reindex code paths, vector storage, and pgvector query shape can be exercised without network access or API keys. A future local model or hosted embedding provider can be added behind the same interface.

Run a no-database smoke check:

```bash
npm run embedding:smoke
```

After importing documents, populate missing chunk embeddings:

```bash
npm run reindex:embeddings
```

To regenerate every chunk embedding:

```bash
npm run reindex:embeddings -w @truth-search/api -- --all
```

You can also start the backend and call:

```bash
curl -X POST http://localhost:3001/admin/reindex \
  -H "Content-Type: application/json" \
  -d '{"all": false, "batchSize": 50}'
```

The reindex response includes the provider name, embedding dimensions, total chunk count, how many chunks needed embeddings, processed count, skipped count, and updated count.

After reindexing, `GET /search` automatically includes semantic candidates for chunks that have embeddings. There is no separate frontend search mode.

## Document And Chunk Views

Checkpoint 5 adds read-only endpoints for browsing imported sources:

```bash
curl http://localhost:3001/documents
curl http://localhost:3001/documents/<document-id>
curl http://localhost:3001/chunks/<chunk-id>
```

- `GET /documents` lists imported documents with basic metadata and chunk counts.
- `GET /documents/:id` returns one document with its chunks in stored order.
- `GET /chunks/:id` returns one full chunk, its source document metadata, and previous/next chunk context when available.

Route IDs are validated as UUIDs with Zod. Missing documents or chunks return clear `404 Not Found` responses.

In the frontend, use the **Search** and **Documents** tabs at the top of the app:

- **Search** finds matching source chunks and can open the full chunk context.
- **Documents** lists imported files and opens a document detail view.
- Document detail shows metadata and all chunks for that document.
- Chunk context shows the full source text, source document metadata, and nearby chunks.

## Environment Files

Copy the examples when you need local overrides:

```bash
cp apps/web/.env.example apps/web/.env
```

The frontend does not connect directly to the database. Backend services will own database access, ingestion, chunking, search, embeddings, and future auth.

## Database Schema

Checkpoint 2 creates two tables:

- `documents`: source-level metadata such as title, source file name/path, document type, date, description, and timestamps.
- `chunks`: searchable document sections with heading/topic text, excerpt, Bible references, keywords, JSON metadata, and a nullable `embedding` vector column.

The first migration enables the Postgres `vector` extension. The `chunks.embedding` column uses `vector(384)`, matching the current placeholder embedding provider and leaving room for a later real embedding model with the same dimension.

Checkpoint 4 adds a GIN full-text index on chunk heading, topic, keywords, and chunk text. Searches use `websearch_to_tsquery`, weighted `to_tsvector` fields, and `ts_rank_cd` so the ranking stays readable and close to standard PostgreSQL behavior.

## Chunking

The basic importer keeps chunking simple and readable:

- Markdown headings start natural sections when present.
- Files without Markdown headings are split by paragraphs.
- Chunks aim for roughly 300 to 800 words when possible.
- Heading/topic metadata and short excerpts are stored with each chunk.
- Re-importing the same source path updates the document and replaces its chunks.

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

Checkpoint 7 should keep typecheck/build passing. The placeholder provider can be verified without Docker/Postgres:

```bash
npm run embedding:smoke
```

When Docker/Postgres is available, import local Markdown/text files, populate missing embeddings, and test hybrid search with:

```bash
npm run compose:up
npm run db:migrate
npm run import:documents
npm run reindex:embeddings
curl "http://localhost:3001/search?q=foot%20washing"
```
