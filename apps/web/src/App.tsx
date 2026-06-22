import { FormEvent, useEffect, useState } from "react";
import {
  chunkDetailResponseSchema,
  databaseOverviewResponseSchema,
  databaseTableResponseSchema,
  documentDetailResponseSchema,
  documentsListResponseSchema,
  searchResponseSchema,
  type ChunkContext,
  type ChunkDetailResponse,
  type DatabaseOverviewResponse,
  type DatabaseTableName,
  type DatabaseTableResponse,
  type DocumentDetailResponse,
  type DocumentSummary,
  type SearchResult
} from "@truth-search/shared";

const examples = ["foot washing", "baptism", "Lord's supper", "John 13", "Acts 2:38"];
const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3001";
const showDatabaseViewer = import.meta.env.DEV;

type View = "search" | "documents" | "document-detail" | "chunk-detail" | "database";
type LoadStatus = "idle" | "loading" | "success" | "error";
type SearchNavigationContext = {
  query: string;
  rank: number;
  limit: number;
};

export function App() {
  const [view, setView] = useState<View>("search");
  const [query, setQuery] = useState("");
  const [featuredResults, setFeaturedResults] = useState<SearchResult[]>([]);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [resultCount, setResultCount] = useState(0);
  const [searchStatus, setSearchStatus] = useState<LoadStatus>("idle");
  const [searchError, setSearchError] = useState("");

  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [documentsStatus, setDocumentsStatus] = useState<LoadStatus>("idle");
  const [documentsError, setDocumentsError] = useState("");

  const [documentDetail, setDocumentDetail] = useState<DocumentDetailResponse | null>(null);
  const [documentStatus, setDocumentStatus] = useState<LoadStatus>("idle");
  const [documentError, setDocumentError] = useState("");

  const [chunkDetail, setChunkDetail] = useState<ChunkDetailResponse | null>(null);
  const [chunkStatus, setChunkStatus] = useState<LoadStatus>("idle");
  const [chunkError, setChunkError] = useState("");
  const [chunkBackView, setChunkBackView] = useState<View>("search");

  const [databaseOverview, setDatabaseOverview] = useState<DatabaseOverviewResponse | null>(null);
  const [databaseTable, setDatabaseTable] = useState<DatabaseTableResponse | null>(null);
  const [selectedDatabaseTable, setSelectedDatabaseTable] = useState<DatabaseTableName>("documents");
  const [databaseStatus, setDatabaseStatus] = useState<LoadStatus>("idle");
  const [databaseError, setDatabaseError] = useState("");

  useEffect(() => {
    void loadViewFromLocation({ replaceHistory: true });

    function handlePopState() {
      void loadViewFromLocation({ replaceHistory: true });
    }

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    if (view === "documents" && documentsStatus === "idle") {
      void loadDocuments();
    }
  }, [documentsStatus, view]);

  useEffect(() => {
    if (showDatabaseViewer && view === "database" && databaseStatus === "idle") {
      void loadDatabaseTable(selectedDatabaseTable, 0);
    }
  }, [databaseStatus, selectedDatabaseTable, view]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await runSearch(query);
  }

  async function loadViewFromLocation(options: { replaceHistory?: boolean } = {}) {
    const location = new URL(window.location.href);
    const chunkMatch = location.pathname.match(/^\/chunks\/([^/]+)$/);

    if (chunkMatch) {
      const searchContext = location.searchParams.get("q")
        ? {
            query: location.searchParams.get("q") ?? "",
            rank: parsePositiveInteger(location.searchParams.get("rank"), 1),
            limit: parsePositiveInteger(location.searchParams.get("limit"), 20)
          }
        : undefined;

      await openChunk(chunkMatch[1], searchContext ? "search" : "documents", searchContext, options);
      return;
    }

    const urlQuery = location.searchParams.get("q");
    if ((location.pathname === "/search" || location.pathname === "/") && urlQuery) {
      await runSearch(urlQuery, options);
      return;
    }

    setView("search");
  }

  async function runSearch(nextQuery: string, options: { replaceHistory?: boolean } = {}) {
    const trimmedQuery = nextQuery.trim();
    setQuery(nextQuery);

    if (!trimmedQuery) {
      setResults([]);
      setFeaturedResults([]);
      setResultCount(0);
      setSearchStatus("idle");
      setSearchError("");
      return;
    }

    setSearchStatus("loading");
    setSearchError("");
    setView("search");
    writeLocation(`/search?q=${encodeURIComponent(trimmedQuery)}`, options.replaceHistory);

    try {
      const searchUrl = new URL("/search", apiBaseUrl);
      searchUrl.searchParams.set("q", trimmedQuery);

      const response = await fetch(searchUrl);

      if (!response.ok) {
        throw new Error(`Search failed with status ${response.status}`);
      }

      const data = searchResponseSchema.parse(await response.json());
      setFeaturedResults(data.featuredResults);
      setResults(data.results);
      setResultCount(data.resultCount);
      setSearchStatus("success");
    } catch (error) {
      setFeaturedResults([]);
      setResults([]);
      setResultCount(0);
      setSearchStatus("error");
      setSearchError(error instanceof Error ? error.message : "Search failed");
    }
  }

  async function loadDocuments() {
    setDocumentsStatus("loading");
    setDocumentsError("");

    try {
      const response = await fetch(new URL("/documents", apiBaseUrl));

      if (!response.ok) {
        throw new Error(`Document list failed with status ${response.status}`);
      }

      const data = documentsListResponseSchema.parse(await response.json());
      setDocuments(data.documents);
      setDocumentsStatus("success");
    } catch (error) {
      setDocuments([]);
      setDocumentsStatus("error");
      setDocumentsError(error instanceof Error ? error.message : "Could not load documents");
    }
  }

  async function openDocument(documentId: string) {
    setView("document-detail");
    setDocumentStatus("loading");
    setDocumentError("");
    setDocumentDetail(null);

    try {
      const response = await fetch(new URL(`/documents/${documentId}`, apiBaseUrl));

      if (!response.ok) {
        throw new Error(`Document failed with status ${response.status}`);
      }

      const data = documentDetailResponseSchema.parse(await response.json());
      setDocumentDetail(data);
      setDocumentStatus("success");
    } catch (error) {
      setDocumentStatus("error");
      setDocumentError(error instanceof Error ? error.message : "Could not load document");
    }
  }

  async function openChunk(
    chunkId: string,
    backView: View,
    searchContext?: SearchNavigationContext,
    options: { replaceHistory?: boolean } = {}
  ) {
    setChunkBackView(backView);
    setView("chunk-detail");
    setChunkStatus("loading");
    setChunkError("");
    setChunkDetail(null);
    writeLocation(buildChunkPath(chunkId, searchContext), options.replaceHistory);

    try {
      const chunkUrl = new URL(`/chunks/${chunkId}`, apiBaseUrl);

      if (searchContext) {
        chunkUrl.searchParams.set("q", searchContext.query);
        chunkUrl.searchParams.set("rank", String(searchContext.rank));
        chunkUrl.searchParams.set("limit", String(searchContext.limit));
      }

      const response = await fetch(chunkUrl);

      if (!response.ok) {
        throw new Error(`Chunk failed with status ${response.status}`);
      }

      const data = chunkDetailResponseSchema.parse(await response.json());
      setChunkDetail(data);
      setChunkStatus("success");
    } catch (error) {
      setChunkStatus("error");
      setChunkError(error instanceof Error ? error.message : "Could not load chunk context");
    }
  }

  async function loadDatabaseTable(table: DatabaseTableName, offset: number) {
    setDatabaseStatus("loading");
    setDatabaseError("");
    setSelectedDatabaseTable(table);

    try {
      const [overviewResponse, tableResponse] = await Promise.all([
        fetch(new URL("/admin/database", apiBaseUrl)),
        fetch(new URL(`/admin/database/${table}?limit=50&offset=${offset}`, apiBaseUrl))
      ]);

      if (!overviewResponse.ok) {
        throw new Error(`Database overview failed with status ${overviewResponse.status}`);
      }

      if (!tableResponse.ok) {
        throw new Error(`Database table failed with status ${tableResponse.status}`);
      }

      setDatabaseOverview(databaseOverviewResponseSchema.parse(await overviewResponse.json()));
      setDatabaseTable(databaseTableResponseSchema.parse(await tableResponse.json()));
      setDatabaseStatus("success");
    } catch (error) {
      setDatabaseTable(null);
      setDatabaseStatus("error");
      setDatabaseError(error instanceof Error ? error.message : "Could not load database");
    }
  }

  return (
    <main className="app-shell">
      <section className="content-panel" aria-labelledby="page-title">
        <header className="app-header">
          <div>
            <p className="eyebrow">Local source library</p>
            <h1 id="page-title">Truth Search</h1>
          </div>
          <nav className="view-tabs" aria-label="Primary views">
            <button
              className={view === "search" || (view === "chunk-detail" && chunkBackView === "search") ? "active" : ""}
              type="button"
              onClick={() => setView("search")}
            >
              Search
            </button>
            <button
              className={
                view === "documents" ||
                view === "document-detail" ||
                (view === "chunk-detail" && chunkBackView !== "search")
                  ? "active"
                  : ""
              }
              type="button"
              onClick={() => setView("documents")}
            >
              Documents
            </button>
            {showDatabaseViewer ? (
              <button className={view === "database" ? "active" : ""} type="button" onClick={() => setView("database")}>
                Database
              </button>
            ) : null}
          </nav>
        </header>

        {view === "search" ? (
          <SearchView
            errorMessage={searchError}
            featuredResults={featuredResults}
            handleSubmit={handleSubmit}
            query={query}
            resultCount={resultCount}
            results={results}
            runSearch={runSearch}
            setQuery={setQuery}
            status={searchStatus}
            onOpenChunk={(chunkId, searchContext) => void openChunk(chunkId, "search", searchContext)}
          />
        ) : null}

        {view === "documents" ? (
          <DocumentsView
            documents={documents}
            errorMessage={documentsError}
            onOpenDocument={(documentId) => void openDocument(documentId)}
            onRefresh={() => void loadDocuments()}
            status={documentsStatus}
          />
        ) : null}

        {view === "document-detail" ? (
          <DocumentDetailView
            detail={documentDetail}
            errorMessage={documentError}
            onBack={() => setView("documents")}
            onOpenChunk={(chunkId) => void openChunk(chunkId, "document-detail")}
            status={documentStatus}
          />
        ) : null}

        {view === "chunk-detail" ? (
          <ChunkDetailView
            detail={chunkDetail}
            errorMessage={chunkError}
            onBack={() => {
              if (chunkDetail?.searchContext) {
                writeLocation(`/search?q=${encodeURIComponent(chunkDetail.searchContext.query)}`);
                void runSearch(chunkDetail.searchContext.query, { replaceHistory: true });
                return;
              }

              setView(chunkBackView);
            }}
            onOpenDocument={(documentId) => void openDocument(documentId)}
            onOpenNearbyDocument={(chunkId) => void openChunk(chunkId, chunkBackView)}
            onOpenNearbySearch={(result, rank) =>
              void openChunk(result.chunkId, "search", {
                query: chunkDetail?.searchContext?.query ?? query,
                rank,
                limit: chunkDetail?.searchContext?.resultCount ?? resultCount
              })
            }
            status={chunkStatus}
          />
        ) : null}

        {showDatabaseViewer && view === "database" ? (
          <DatabaseView
            errorMessage={databaseError}
            overview={databaseOverview}
            selectedTable={selectedDatabaseTable}
            status={databaseStatus}
            table={databaseTable}
            onLoadTable={(table, offset) => void loadDatabaseTable(table, offset)}
          />
        ) : null}
      </section>
    </main>
  );
}

type SearchViewProps = {
  errorMessage: string;
  featuredResults: SearchResult[];
  handleSubmit: (event: FormEvent<HTMLFormElement>) => void;
  query: string;
  resultCount: number;
  results: SearchResult[];
  runSearch: (query: string) => Promise<void>;
  setQuery: (query: string) => void;
  status: LoadStatus;
  onOpenChunk: (chunkId: string, searchContext: SearchNavigationContext) => void;
};

function SearchView({
  errorMessage,
  featuredResults,
  handleSubmit,
  query,
  resultCount,
  results,
  runSearch,
  setQuery,
  status,
  onOpenChunk
}: SearchViewProps) {
  return (
    <>
      <p className="intro">
        Search private research documents by source and context. Results are source material from imported document
        chunks, not generated answers.
      </p>

      <form className="search-form" onSubmit={handleSubmit}>
        <label htmlFor="search-query">Search documents</label>
        <div className="search-row">
          <input
            id="search-query"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Try foot washing"
          />
          <button type="submit">Search</button>
        </div>
      </form>

      <div className="examples" aria-label="Example searches">
        {examples.map((example) => (
          <button key={example} type="button" onClick={() => void runSearch(example)}>
            {example}
          </button>
        ))}
      </div>

      <SearchResults
        errorMessage={errorMessage}
        featuredResults={featuredResults}
        query={query}
        resultCount={resultCount}
        results={results}
        status={status}
        onOpenChunk={onOpenChunk}
      />
    </>
  );
}

type SearchResultsProps = {
  errorMessage: string;
  featuredResults: SearchResult[];
  query: string;
  resultCount: number;
  results: SearchResult[];
  status: LoadStatus;
  onOpenChunk: (chunkId: string, searchContext: SearchNavigationContext) => void;
};

function SearchResults({
  errorMessage,
  featuredResults,
  query,
  resultCount,
  results,
  status,
  onOpenChunk
}: SearchResultsProps) {
  if (status === "idle") {
    return null;
  }

  if (status === "loading") {
    return <p className="notice-state">Searching source material...</p>;
  }

  if (status === "error") {
    return <p className="notice-state notice-state-error">Could not search right now. {errorMessage}</p>;
  }

  if (featuredResults.length === 0 && results.length === 0) {
    return <p className="notice-state">No results found. Try a related word or phrase from the source document.</p>;
  }

  return (
    <section className="results" aria-label="Search results">
      <div className="results-summary">
        <h2>
          {resultCount} result{resultCount === 1 ? "" : "s"}
        </h2>
        <p>Hybrid ranking from imported source chunks</p>
      </div>

      {featuredResults.length > 0 ? (
        <section className="featured-results" aria-label="Official IA source results">
          <div>
            <p className="eyebrow">Official / IA Source</p>
            <h2>Featured from tjc.org</h2>
          </div>
          <div className="result-list">
            {featuredResults.map((result, index) => (
              <SearchResultCard
                key={`featured-${result.chunkId}`}
                result={result}
                resultCount={resultCount}
                resultIndex={index}
                query={query}
                onOpenChunk={onOpenChunk}
                featured
              />
            ))}
          </div>
        </section>
      ) : null}

      {featuredResults.length > 0 && results.length > 0 ? <h2 className="results-subheading">Other relevant results</h2> : null}

      <div className="result-list">
        {results.map((result, index) => (
          <SearchResultCard
            key={result.chunkId}
            result={result}
            resultCount={resultCount}
            resultIndex={featuredResults.length + index}
            query={query}
            onOpenChunk={onOpenChunk}
          />
        ))}
      </div>
    </section>
  );
}

function SearchResultCard({
  featured = false,
  onOpenChunk,
  query,
  result,
  resultCount,
  resultIndex
}: {
  featured?: boolean;
  onOpenChunk: (chunkId: string, searchContext: SearchNavigationContext) => void;
  query: string;
  result: SearchResult;
  resultCount: number;
  resultIndex: number;
}) {
  return (
    <article className={featured ? "result-card featured-card" : "result-card"}>
      <div className="result-card-header">
        <div>
          {featured ? <span className="source-badge">Official source</span> : null}
          <h3>{result.heading ?? result.topic ?? "Untitled section"}</h3>
          <p className="source-line">
            {result.documentTitle}
            {formatMetadata([result.documentType, result.documentDate])}
          </p>
        </div>
        <span className="rank">Score {formatRank(result.rank)}</span>
      </div>

      <HighlightedExcerpt text={result.excerpt} />

      <div className="score-details" aria-label="Score details">
        <span>{formatMatchSource(result.matchSource)}</span>
        <span>Keyword {formatScore(result.keywordScore)}</span>
        <span>Semantic {formatScore(result.semanticScore)}</span>
      </div>
      <p className="score-note">{result.scoreExplanation}</p>

      <div className="result-meta">
        <span>{result.sourceName ?? result.sourceFileName}</span>
        <span>{result.sourceFileName}</span>
        {result.matchedKeywords.length > 0 ? <span>Matched keywords: {result.matchedKeywords.join(", ")}</span> : null}
      </div>

      <button
        className="context-button"
        type="button"
        onClick={() =>
          onOpenChunk(result.chunkId, {
            query,
            rank: resultIndex + 1,
            limit: resultCount || 20
          })
        }
      >
        Open source context
      </button>
    </article>
  );
}

type DocumentsViewProps = {
  documents: DocumentSummary[];
  errorMessage: string;
  status: LoadStatus;
  onOpenDocument: (documentId: string) => void;
  onRefresh: () => void;
};

function DocumentsView({ documents, errorMessage, status, onOpenDocument, onRefresh }: DocumentsViewProps) {
  return (
    <section className="stacked-view" aria-label="Documents">
      <div className="view-heading">
        <div>
          <h2>Documents</h2>
          <p>Imported source files with their stored chunk counts.</p>
        </div>
        <button className="secondary-button" type="button" onClick={onRefresh}>
          Refresh
        </button>
      </div>

      {status === "loading" ? <p className="notice-state">Loading imported documents...</p> : null}
      {status === "error" ? <p className="notice-state notice-state-error">Could not load documents. {errorMessage}</p> : null}
      {status === "success" && documents.length === 0 ? (
        <p className="notice-state">No documents have been imported yet.</p>
      ) : null}

      <div className="document-list">
        {documents.map((document) => (
          <article className="document-card" key={document.id}>
            <div>
              <h3>{document.title}</h3>
              <p className="source-line">
                {document.sourceFileName}
                {formatMetadata([document.documentType, document.date])}
              </p>
              {document.description ? <p className="description">{document.description}</p> : null}
            </div>
            <div className="card-actions">
              <span>{document.chunkCount} chunks</span>
              <button className="context-button" type="button" onClick={() => onOpenDocument(document.id)}>
                Open document
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

type DocumentDetailViewProps = {
  detail: DocumentDetailResponse | null;
  errorMessage: string;
  status: LoadStatus;
  onBack: () => void;
  onOpenChunk: (chunkId: string) => void;
};

function DocumentDetailView({ detail, errorMessage, status, onBack, onOpenChunk }: DocumentDetailViewProps) {
  return (
    <section className="stacked-view" aria-label="Document detail">
      <button className="text-button" type="button" onClick={onBack}>
        Back to documents
      </button>

      {status === "loading" ? <p className="notice-state">Loading document...</p> : null}
      {status === "error" ? <p className="notice-state notice-state-error">Could not load document. {errorMessage}</p> : null}

      {detail ? (
        <>
          <div className="detail-header">
            <p className="eyebrow">Source document</p>
            <h2>{detail.document.title}</h2>
            <p className="source-line">
              {detail.document.sourceFileName}
              {formatMetadata([detail.document.documentType, detail.document.date])}
            </p>
            {detail.document.description ? <p className="description">{detail.document.description}</p> : null}
            <p className="source-path">{detail.document.sourceFilePath}</p>
          </div>

          <div className="chunk-list">
            {detail.chunks.map((chunk) => (
              <article className="chunk-card" key={chunk.id}>
                <p className="chunk-index">Chunk {chunk.chunkIndex + 1}</p>
                <h3>{chunk.heading ?? chunk.topic ?? "Untitled section"}</h3>
                {chunk.excerpt ? <p className="excerpt plain">{chunk.excerpt}</p> : null}
                <ChunkTags chunk={chunk} />
                <button className="context-button" type="button" onClick={() => onOpenChunk(chunk.id)}>
                  Open source context
                </button>
              </article>
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}

type ChunkDetailViewProps = {
  detail: ChunkDetailResponse | null;
  errorMessage: string;
  status: LoadStatus;
  onBack: () => void;
  onOpenDocument: (documentId: string) => void;
  onOpenNearbyDocument: (chunkId: string) => void;
  onOpenNearbySearch: (result: SearchResult, rank: number) => void;
};

function ChunkDetailView({
  detail,
  errorMessage,
  status,
  onBack,
  onOpenDocument,
  onOpenNearbyDocument,
  onOpenNearbySearch
}: ChunkDetailViewProps) {
  const searchContext = detail?.searchContext ?? null;

  return (
    <section className="stacked-view" aria-label="Chunk context">
      <button className="text-button" type="button" onClick={onBack}>
        {searchContext ? "Back to search results" : "Back"}
      </button>

      {status === "loading" ? <p className="notice-state">Loading source context...</p> : null}
      {status === "error" ? <p className="notice-state notice-state-error">Could not load chunk context. {errorMessage}</p> : null}

      {detail ? (
        <>
          <div className="detail-header">
            <p className="eyebrow">Source material</p>
            <h2>{detail.chunk.heading ?? detail.chunk.topic ?? `Chunk ${detail.chunk.chunkIndex + 1}`}</h2>
            {searchContext ? (
              <p className="search-context-line">
                Result {searchContext.resultIndex} of {searchContext.resultCount} for <strong>{searchContext.query}</strong>
              </p>
            ) : null}
            <p className="source-line">
              {detail.document.title}
              {formatMetadata([detail.document.documentType, detail.document.date])}
            </p>
            <p className="source-note">The text below is imported source content, not generated commentary.</p>
            <button className="secondary-button" type="button" onClick={() => onOpenDocument(detail.document.id)}>
              Open document
            </button>
          </div>

          <article className="source-text">
            {detail.chunk.chunkText.split(/\n{2,}/).map((paragraph, index) => (
              <p key={`${paragraph.slice(0, 20)}-${index}`}>{paragraph}</p>
            ))}
          </article>

          <ChunkTags chunk={detail.chunk} />

          {searchContext ? (
            <section className="related-results" aria-label="Related search results">
              <div>
                <p className="eyebrow">Related search results</p>
                <h3>Search ranking neighbors</h3>
              </div>
              <div className="nearby-grid">
                <NearbySearchResult
                  label="Previous search result"
                  rank={searchContext.resultIndex - 1}
                  result={searchContext.previousSearchResult}
                  onOpen={onOpenNearbySearch}
                />
                <NearbySearchResult
                  label="Next search result"
                  rank={searchContext.resultIndex + 1}
                  result={searchContext.nextSearchResult}
                  onOpen={onOpenNearbySearch}
                />
              </div>
            </section>
          ) : (
            <section className="related-results" aria-label="Document-order context">
              <div>
                <p className="eyebrow">Source document context</p>
                <h3>Document-order neighbors</h3>
              </div>
              <div className="nearby-grid">
                <NearbyChunk label="Previous in document" chunk={detail.previousChunk} onOpen={onOpenNearbyDocument} />
                <NearbyChunk label="Next in document" chunk={detail.nextChunk} onOpen={onOpenNearbyDocument} />
              </div>
            </section>
          )}
        </>
      ) : null}
    </section>
  );
}

function NearbySearchResult({
  label,
  rank,
  result,
  onOpen
}: {
  label: string;
  rank: number;
  result: SearchResult | null;
  onOpen: (result: SearchResult, rank: number) => void;
}) {
  if (!result) {
    return (
      <article className="nearby-card empty">
        <h3>{label}</h3>
        <p>No ranked search result available.</p>
      </article>
    );
  }

  return (
    <article className="nearby-card">
      <h3>{label}</h3>
      <p className="chunk-index">Result {rank}</p>
      <p className="nearby-title">{result.heading ?? result.topic ?? "Untitled section"}</p>
      <p className="source-line">
        {result.documentTitle}
        {formatMetadata([result.documentType, result.documentDate])}
      </p>
      <HighlightedExcerpt text={result.excerpt} />
      <div className="score-details compact" aria-label="Score details">
        <span>{formatMatchSource(result.matchSource)}</span>
        <span>Score {formatRank(result.rank)}</span>
      </div>
      <p className="result-meta">{result.sourceFileName}</p>
      <button className="context-button" type="button" onClick={() => onOpen(result, rank)}>
        Open
      </button>
    </article>
  );
}

function NearbyChunk({
  chunk,
  label,
  onOpen
}: {
  chunk: ChunkContext | null;
  label: string;
  onOpen: (chunkId: string) => void;
}) {
  if (!chunk) {
    return (
      <article className="nearby-card empty">
        <h3>{label}</h3>
        <p>No nearby chunk available.</p>
      </article>
    );
  }

  return (
    <article className="nearby-card">
      <h3>{label}</h3>
      <p className="chunk-index">Chunk {chunk.chunkIndex + 1}</p>
      <p>{chunk.heading ?? chunk.topic ?? chunk.excerpt ?? "Untitled section"}</p>
      <button className="context-button" type="button" onClick={() => onOpen(chunk.id)}>
        Open
      </button>
    </article>
  );
}

function ChunkTags({ chunk }: { chunk: Pick<ChunkContext, "bibleReferences" | "keywords"> }) {
  if (chunk.bibleReferences.length === 0 && chunk.keywords.length === 0) {
    return null;
  }

  return (
    <div className="tag-row">
      {chunk.bibleReferences.map((reference) => (
        <span key={`reference-${reference}`}>{reference}</span>
      ))}
      {chunk.keywords.map((keyword) => (
        <span key={`keyword-${keyword}`}>{keyword}</span>
      ))}
    </div>
  );
}

type DatabaseViewProps = {
  errorMessage: string;
  overview: DatabaseOverviewResponse | null;
  selectedTable: DatabaseTableName;
  status: LoadStatus;
  table: DatabaseTableResponse | null;
  onLoadTable: (table: DatabaseTableName, offset: number) => void;
};

function DatabaseView({ errorMessage, overview, selectedTable, status, table, onLoadTable }: DatabaseViewProps) {
  const canPageBack = Boolean(table && table.offset > 0);
  const canPageForward = Boolean(table && table.offset + table.limit < table.totalRows);
  const tableNames: DatabaseTableName[] = ["documents", "chunks"];

  return (
    <section className="stacked-view" aria-label="Database viewer">
      <div className="view-heading">
        <div>
          <h2>Database</h2>
          <p>Read-only view of imported source tables.</p>
        </div>
        <button className="secondary-button" type="button" onClick={() => onLoadTable(selectedTable, table?.offset ?? 0)}>
          Refresh
        </button>
      </div>

      <div className="database-table-tabs" aria-label="Database tables">
        {tableNames.map((tableName) => {
          const summary = overview?.tables.find((item) => item.name === tableName);

          return (
            <button
              className={selectedTable === tableName ? "active" : ""}
              key={tableName}
              type="button"
              onClick={() => onLoadTable(tableName, 0)}
            >
              <span>{tableName}</span>
              <small>{summary ? `${summary.rowCount} rows` : "Table"}</small>
            </button>
          );
        })}
      </div>

      {status === "loading" ? <p className="notice-state">Loading database rows...</p> : null}
      {status === "error" ? <p className="notice-state notice-state-error">Could not load database. {errorMessage}</p> : null}

      {table ? (
        <>
          <div className="database-toolbar">
            <p>
              Showing {table.totalRows === 0 ? 0 : table.offset + 1}-{Math.min(table.offset + table.limit, table.totalRows)} of{" "}
              {table.totalRows}
            </p>
            <div>
              <button
                className="text-button"
                disabled={!canPageBack}
                type="button"
                onClick={() => onLoadTable(table.table, Math.max(0, table.offset - table.limit))}
              >
                Previous
              </button>
              <button
                className="text-button"
                disabled={!canPageForward}
                type="button"
                onClick={() => onLoadTable(table.table, table.offset + table.limit)}
              >
                Next
              </button>
            </div>
          </div>

          <div className="database-table-wrap">
            <table className="database-table">
              <thead>
                <tr>
                  {table.columns.map((column) => (
                    <th key={column} scope="col">
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row, rowIndex) => (
                  <tr key={`${table.table}-${table.offset + rowIndex}`}>
                    {table.columns.map((column) => (
                      <td key={column}>{formatDatabaseValue(row[column])}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {table.rows.length === 0 ? <p className="notice-state">This table has no rows yet.</p> : null}
        </>
      ) : null}
    </section>
  );
}

function HighlightedExcerpt({ text }: { text: string }) {
  const parts = text.split(/(\[\[|\]\])/);
  let highlighted = false;

  return (
    <p className="excerpt">
      {parts.map((part, index) => {
        if (part === "[[") {
          highlighted = true;
          return null;
        }

        if (part === "]]") {
          highlighted = false;
          return null;
        }

        return highlighted ? (
          <mark key={`${part}-${index}`}>{part}</mark>
        ) : (
          <span key={`${part}-${index}`}>{part}</span>
        );
      })}
    </p>
  );
}

function formatDatabaseValue(value: unknown) {
  if (value === null || value === undefined) {
    return <span className="muted-cell">null</span>;
  }

  if (typeof value === "boolean") {
    return value ? "true" : "false";
  }

  if (typeof value === "string") {
    return value.length > 240 ? `${value.slice(0, 240)}...` : value;
  }

  if (typeof value === "number") {
    return value;
  }

  return JSON.stringify(value);
}

function buildChunkPath(chunkId: string, searchContext?: SearchNavigationContext) {
  const path = `/chunks/${chunkId}`;

  if (!searchContext) {
    return path;
  }

  const params = new URLSearchParams({
    q: searchContext.query,
    rank: String(searchContext.rank),
    limit: String(searchContext.limit)
  });

  return `${path}?${params.toString()}`;
}

function parsePositiveInteger(value: string | null, fallback: number) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function writeLocation(path: string, replace = false) {
  if (window.location.pathname + window.location.search === path) {
    return;
  }

  if (replace) {
    window.history.replaceState(null, "", path);
    return;
  }

  window.history.pushState(null, "", path);
}

function formatMetadata(parts: Array<string | null>) {
  const presentParts = parts.filter((part): part is string => Boolean(part));
  return presentParts.length > 0 ? ` - ${presentParts.join(" - ")}` : "";
}

function formatRank(rank: number) {
  return rank.toFixed(3).replace(/0+$/, "").replace(/\.$/, "");
}

function formatScore(score: number) {
  return score.toFixed(2);
}

function formatMatchSource(matchSource: SearchResult["matchSource"]) {
  if (matchSource === "hybrid") {
    return "Keyword + semantic";
  }

  if (matchSource === "semantic") {
    return "Semantic";
  }

  return "Keyword";
}
