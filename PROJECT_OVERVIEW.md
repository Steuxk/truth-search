Build a local-first Christian research document search tool from scratch.

The goal is to help Christians, truth seekers, and researchers search across a private collection of truth research documents. The documents may include Q&A, discussions, topic studies, articles, meeting minutes, transcripts, and mixed-content documents. A single document may contain many unrelated topics, so the system must retrieve relevant sections/chunks rather than only matching entire documents.

## Current implementation status

The MVP checkpoint sequence has been implemented through Checkpoint 7:

* Checkpoint 1: monorepo scaffold with Vite React frontend, Fastify backend, shared package, Docker Compose, and README.
* Checkpoint 2: Drizzle/Postgres schema for `documents` and `chunks`, pgvector extension, migration setup, and DB health wiring.
* Checkpoint 3: Markdown/text import from `data/documents`, chunking, document upsert, chunk replacement, CLI import, and `POST /admin/import-documents`.
* Checkpoint 4: PostgreSQL full-text keyword search and frontend result cards.
* Checkpoint 5: document list/detail and chunk context endpoints/views.
* Checkpoint 6: `EmbeddingService` abstraction, local Transformers embeddings with placeholder fallback, embedding reindex path, and pgvector semantic query helper.
* Checkpoint 7: hybrid search combining keyword and semantic signals with score explanation fields.

Integration status:

* Docker/Postgres integration has run successfully in this environment.
* Drizzle migrations have been applied.
* The local database has been fully vectorized with the Transformers embedding provider.
* Normal import scripts and `/admin/import-*` endpoints automatically run a missing-only embedding reindex after they import chunks.

Recommended fresh-database verification:

```bash
cp apps/api/.env.example apps/api/.env
npm run compose:up
npm run db:migrate
npm run import:documents
npm run dev:api
curl "http://localhost:3001/search?q=foot%20washing"
```

Keep the product source-based. Do not turn this into a chatbot or generated-answer product without a new explicit requirement.

Example user query:

“foot washing”

Expected result:

The search page should return relevant chunks from across all documents, showing the matching section, source document, excerpt, metadata, and a way to open the full context.

## High-level product goal

Create a trustworthy searchable document library, not a chatbot-first product.

The primary goal is source-based retrieval:

* Help users find relevant sections quickly.
* Preserve the source and context.
* Make it clear where every result came from.
* Avoid generating unsupported theological claims.
* Add AI summaries only later, and only when grounded in retrieved sources.

## Architecture requirements

Use a clear separation between frontend and backend responsibilities.

Do not use:

* Next.js server actions
* Next.js API routes
* full-stack Next.js architecture
* direct database access from the frontend
* tRPC in the first version unless there is a strong reason

Use:

* Vite + React + TypeScript for the frontend
* Fastify + TypeScript for the backend
* PostgreSQL running locally in Docker
* pgvector for semantic vector search
* Drizzle ORM for schema, migrations, and typed database access
* Zod for request validation
* REST endpoints first
* Docker Compose for local infrastructure

Prefer explicit, boring, auditable architecture over framework magic. Keep the project understandable for a beginner.

## Repository structure

Use a monorepo-style structure:

truth-search/
apps/
web/          # Vite React TypeScript frontend
api/          # Fastify TypeScript backend

packages/
shared/       # shared TypeScript types and Zod schemas

infra/
docker-compose.yml  # local Postgres + pgvector

data/
documents/    # local source documents for import

README.md

The frontend must never connect directly to the database. All database access, document ingestion, chunking, embedding generation, search ranking, and future authentication/authorization should happen in the backend.

## Core data model

Create database tables for at least:

### documents

Stores original document-level metadata.

Fields should include:

* id
* title
* source_file_name
* source_file_path
* document_type
* date
* description
* created_at
* updated_at

### chunks

Stores searchable sections from documents.

Fields should include:

* id
* document_id
* chunk_index
* heading
* topic
* chunk_text
* excerpt
* bible_references
* keywords
* metadata JSON
* embedding vector column using pgvector
* created_at
* updated_at

### optional later tables

Prepare the design so these can be added later:

* topics
* tags
* chunk_tags
* saved_searches
* user_notes
* document_import_jobs

## Search requirements

The search should eventually support hybrid search:

1. Keyword search
2. Semantic search
3. Combined ranking

For the first working MVP, implement keyword search first using PostgreSQL full-text search.

Then prepare or implement semantic search using pgvector.

Search flow:

1. User enters a query, for example “foot washing”.
2. Frontend calls the backend REST API.
3. Backend searches the chunks table.
4. Backend returns ranked result cards.
5. Frontend displays source-aware search results.

Result card should show:

* chunk heading or topic
* document title
* document type
* date if available
* relevant excerpt
* source file name
* matched keywords if available
* button/link to open full chunk context

## Semantic search requirements

Use pgvector for semantic search.

The database should support storing embeddings for each chunk.

For local-first development, prefer a local embedding model if feasible. If a local embedding model would make the first version too complex, design the embedding interface so it can later support either:

* local embedding model
* OpenAI embeddings
* another embedding provider

Do not hard-code the embedding provider deeply into the app. Create an abstraction such as:

EmbeddingService

* embedText(text: string): Promise<number[]>
* embedBatch(texts: string[]): Promise<number[][]>

For the first MVP, it is acceptable to stub semantic search or provide a simple implementation plan, but the database schema and code structure should be ready for pgvector semantic search.

## Document ingestion requirements

Create an import pipeline that can read documents from the local data/documents folder.

Start with plain text and Markdown files first.

Prepare the code so PDF and DOCX support can be added later.

The ingestion pipeline should:

1. Read source documents from data/documents.
2. Extract text.
3. Split text into chunks.
4. Infer basic metadata where possible.
5. Store document records.
6. Store chunk records.
7. Optionally generate embeddings for chunks.

Chunking should be simple but sensible.

Initial chunking approach:

* Split by Markdown headings if available.
* Otherwise split by paragraphs.
* Keep chunks around 300–800 words where possible.
* Preserve nearby headings as chunk metadata.
* Preserve source document title and file path.
* Do not lose the original source context.

The success of this project depends heavily on good chunking, so keep the chunking code clean, documented, and easy to improve later.

## Backend API requirements

Create REST endpoints such as:

GET /health

Returns basic backend health.

POST /admin/import-documents

Imports or re-imports documents from the local data/documents folder.

GET /search?q=foot%20washing

Searches chunks and returns ranked results.

GET /documents

Lists imported documents.

GET /documents/:id

Returns document metadata and related chunks.

GET /chunks/:id

Returns a full chunk with document metadata and nearby context if available.

POST /admin/reindex

Rebuilds keyword search indexes and/or embeddings.

Use Zod to validate request query params, route params, and request bodies.

## Frontend requirements

Create a clean, simple React frontend.

Pages/views:

### Home / Search page

* Large search input
* Short explanation of the tool
* Search button
* Example searches such as:

  * foot washing
  * baptism
  * Lord’s supper
  * John 13
  * Acts 2:38

### Search results page or state

* Shows result cards
* Shows number of results
* Shows the original query
* Allows user to open full chunk context

### Document list page

* Shows imported documents
* Allows opening a document detail view

### Document detail page

* Shows metadata
* Shows chunks belonging to the document

### Chunk detail view

* Shows the full chunk
* Shows source document
* Shows nearby chunks if available
* Makes it clear this is source material, not generated content

## Design principles

The tool should feel calm, trustworthy, readable, and research-oriented.

Prioritize:

* clarity
* source traceability
* readable excerpts
* simple navigation
* minimal visual clutter
* beginner-friendly UX

Do not make the first version visually flashy. Make it useful and dependable first.

## Security and architecture principles

Even though this is a local-first app, keep the architecture clean.

Rules:

* Frontend must not access the database directly.
* Backend owns all database access.
* Backend validates all inputs with Zod.
* Search query parameters must be validated.
* Admin routes should be clearly separated under /admin.
* Do not add authentication yet unless necessary, but structure the backend so authentication can be added later.
* Do not put secrets in frontend code.
* Use environment variables for database URLs and embedding provider configuration.
* Keep local development setup clear in README.

## Development setup

Provide:

* package scripts for running frontend and backend
* Docker Compose for local Postgres with pgvector enabled
* database migration scripts using Drizzle
* seed/import command for local documents
* README instructions written for a beginner

The README should explain:

1. What the app does
2. How to install dependencies
3. How to start Postgres locally
4. How to run migrations
5. How to add documents
6. How to import documents
7. How to start the backend
8. How to start the frontend
9. How keyword search works
10. How semantic search will work or currently works

## Implementation order

Build this in small, working checkpoints.

### Checkpoint 1: Project scaffold

* Create monorepo structure.
* Add Vite React frontend.
* Add Fastify backend.
* Add shared package for Zod schemas/types.
* Add Docker Compose with local Postgres + pgvector.
* Add README with setup instructions.

### Checkpoint 2: Database schema

* Add Drizzle ORM.
* Add documents and chunks tables.
* Enable pgvector extension.
* Add migration scripts.
* Verify database connection from backend.

### Checkpoint 3: Basic document import

* Read .txt and .md files from data/documents.
* Extract text.
* Split into chunks.
* Store documents and chunks.
* Add POST /admin/import-documents endpoint.
* Add simple logging of imported files/chunks.

### Checkpoint 4: Keyword search

* Add PostgreSQL full-text search over chunk_text, heading, topic, and keywords.
* Add GET /search endpoint.
* Return ranked result cards.
* Add frontend search page and result cards.

### Checkpoint 5: Document and chunk views

* Add GET /documents.
* Add GET /documents/:id.
* Add GET /chunks/:id.
* Add frontend document list, document detail, and chunk detail views.

### Checkpoint 6: Semantic search preparation

* Add embedding vector column using pgvector.
* Add EmbeddingService abstraction.
* Add code path for generating and storing embeddings.
* Add placeholder or local embedding provider if feasible.
* Add pgvector similarity query structure.

### Checkpoint 7: Hybrid search

* Combine keyword search score and semantic similarity score.
* Return results with score explanation fields where useful.
* Keep ranking logic readable and easy to tune.

## Important constraints

* Keep the code beginner-friendly.
* Add comments where the architecture may be confusing.
* Avoid unnecessary abstractions.
* Avoid premature auth, payments, teams, deployment, or SaaS features.
* Do not build a chatbot yet.
* Do not add AI-generated answers in the first MVP.
* Focus on reliable retrieval and source traceability first.

## Final expected result

At the end of the MVP, I should be able to:

1. Put Markdown or text documents into data/documents.
2. Run a local import command or admin endpoint.
3. Start local Postgres, backend, and frontend.
4. Open the local web app.
5. Search for “foot washing”.
6. See relevant chunks from multiple documents.
7. Open a result and view its source context.
8. Understand from the README how the system works and how to extend it.

Build carefully in small commits/checkpoints. After each checkpoint, make sure the app still runs.
