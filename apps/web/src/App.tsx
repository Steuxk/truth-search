import { FormEvent, useEffect, useRef, useState, type ReactNode } from "react";
import {
  getSourceFilterLabels,
  normalizeSourceFilters,
  chunkDetailResponseSchema,
  documentDetailResponseSchema,
  documentsListResponseSchema,
  searchResponseSchema,
  SOURCE_FILTERS,
  toggleSourceFilter,
  truncateWords,
  type BibleBookIntroduction,
  type BibleStudyGuideTopic,
  type ChunkContext,
  type ChunkDetailResponse,
  type DocumentDetailResponse,
  type DocumentSummary,
  type SourceFilterId,
  type SearchResult
} from "@truth-search/shared";

const basicBeliefs = [
  "One True God",
  "Bible",
  "Church",
  "Baptism",
  "Holy Spirit",
  "Footwashing",
  "Holy Communion",
  "Sabbath",
  "Salvation",
  "Coming of Christ"
];
const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3001";
const basicBeliefSourceLine = "Basic belief, IA site";
const basicBeliefSourceUrl = "https://tjc.org/intro-to-basic-beliefs/";
const offeringFeastSourceLine = "Offering and Feast, IA site";
const offeringFeastSourceUrl =
  "https://ia.tjc.org/elibrary/ContentDetail.aspx?ItemID=14133&TOC=14133;14116;14117;14118;14119;14120;14121;14122;14124;14125;14126;14129;14130;14131&langid=1";

type View = "search" | "documents" | "document-detail" | "chunk-detail";
type LoadStatus = "idle" | "loading" | "success" | "error";
type SearchNavigationContext = {
  query: string;
  rank: number;
  limit: number;
  sourceFilters: SourceFilterId[];
};

export function App() {
  const [view, setView] = useState<View>("search");
  const [query, setQuery] = useState("");
  const [featuredResults, setFeaturedResults] = useState<SearchResult[]>([]);
  const [bookIntroduction, setBookIntroduction] = useState<BibleBookIntroduction | null>(null);
  const [guideTopics, setGuideTopics] = useState<BibleStudyGuideTopic[]>([]);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [resultCount, setResultCount] = useState(0);
  const [searchStatus, setSearchStatus] = useState<LoadStatus>("idle");
  const [searchError, setSearchError] = useState("");
  const [selectedSourceFilters, setSelectedSourceFilters] = useState<SourceFilterId[]>(["all"]);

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
            limit: parsePositiveInteger(location.searchParams.get("limit"), 20),
            sourceFilters: parseSourceFiltersFromLocation(location)
          }
        : undefined;

      await openChunk(chunkMatch[1], searchContext ? "search" : "documents", searchContext, options);
      return;
    }

    const urlQuery = location.searchParams.get("q");
    if ((location.pathname === "/search" || location.pathname === "/") && urlQuery) {
      await runSearch(urlQuery, options, parseSourceFiltersFromLocation(location));
      return;
    }

    setView("search");
  }

  async function runSearch(
    nextQuery: string,
    options: { replaceHistory?: boolean } = {},
    nextSourceFilters: SourceFilterId[] = selectedSourceFilters
  ) {
    const trimmedQuery = nextQuery.trim();
    const normalizedSourceFilters = normalizeSourceFilters(nextSourceFilters);
    setQuery(nextQuery);
    setSelectedSourceFilters(normalizedSourceFilters);

    if (!trimmedQuery) {
      setResults([]);
      setFeaturedResults([]);
      setBookIntroduction(null);
      setGuideTopics([]);
      setResultCount(0);
      setSearchStatus("idle");
      setSearchError("");
      return;
    }

    setSearchStatus("loading");
    setSearchError("");
    setView("search");
    writeLocation(buildSearchPath(trimmedQuery, normalizedSourceFilters), options.replaceHistory);

    try {
      const searchUrl = new URL("/search", apiBaseUrl);
      searchUrl.searchParams.set("q", trimmedQuery);
      const sourcesParam = buildSourcesParam(normalizedSourceFilters);

      if (sourcesParam) {
        searchUrl.searchParams.set("sources", sourcesParam);
      }

      const response = await fetch(searchUrl);

      if (!response.ok) {
        throw new Error(`Search failed with status ${response.status}`);
      }

      const data = searchResponseSchema.parse(await response.json());
      setFeaturedResults(data.featuredResults);
      setBookIntroduction(data.bookIntroduction);
      setGuideTopics(data.guideTopics);
      setResults(data.results);
      setResultCount(data.resultCount);
      setSearchStatus("success");
    } catch (error) {
      setFeaturedResults([]);
      setBookIntroduction(null);
      setGuideTopics([]);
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
    if (searchContext) {
      setSelectedSourceFilters(normalizeSourceFilters(searchContext.sourceFilters));
    }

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
        const sourcesParam = buildSourcesParam(searchContext.sourceFilters);

        if (sourcesParam) {
          chunkUrl.searchParams.set("sources", sourcesParam);
        }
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

  function returnHome() {
    setQuery("");
    setFeaturedResults([]);
    setBookIntroduction(null);
    setGuideTopics([]);
    setResults([]);
    setResultCount(0);
    setSearchStatus("idle");
    setSearchError("");
    setSelectedSourceFilters(["all"]);
    setView("search");
    writeLocation("/");
  }

  return (
    <main className="app-shell">
      <section className="content-panel" aria-label="Truth Search">
        <header className="app-header">
          <button className="site-mark" type="button" onClick={returnHome} aria-label="Go to Truth Search home">
            <span>Truth Search</span>
            <p>Local source library</p>
          </button>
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
          </nav>
        </header>

        {view === "search" ? (
          <SearchView
            errorMessage={searchError}
            bookIntroduction={bookIntroduction}
            featuredResults={featuredResults}
            guideTopics={guideTopics}
            handleSubmit={handleSubmit}
            query={query}
            resultCount={resultCount}
            results={results}
            runSearch={(nextQuery) => runSearch(nextQuery)}
            selectedSourceFilters={selectedSourceFilters}
            setSelectedSourceFilters={setSelectedSourceFilters}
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
                writeLocation(buildSearchPath(chunkDetail.searchContext.query, selectedSourceFilters));
                void runSearch(chunkDetail.searchContext.query, { replaceHistory: true }, selectedSourceFilters);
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
                limit: chunkDetail?.searchContext?.resultCount ?? resultCount,
                sourceFilters: selectedSourceFilters
              })
            }
            status={chunkStatus}
          />
        ) : null}

      </section>
    </main>
  );
}

type SearchViewProps = {
  errorMessage: string;
  bookIntroduction: BibleBookIntroduction | null;
  featuredResults: SearchResult[];
  guideTopics: BibleStudyGuideTopic[];
  handleSubmit: (event: FormEvent<HTMLFormElement>) => void;
  query: string;
  resultCount: number;
  results: SearchResult[];
  runSearch: (query: string) => Promise<void>;
  selectedSourceFilters: SourceFilterId[];
  setSelectedSourceFilters: (sourceFilters: SourceFilterId[]) => void;
  setQuery: (query: string) => void;
  status: LoadStatus;
  onOpenChunk: (chunkId: string, searchContext: SearchNavigationContext) => void;
};

function SearchView({
  errorMessage,
  bookIntroduction,
  featuredResults,
  guideTopics,
  handleSubmit,
  query,
  resultCount,
  results,
  runSearch,
  selectedSourceFilters,
  setSelectedSourceFilters,
  setQuery,
  status,
  onOpenChunk
}: SearchViewProps) {
  const hasActiveSearch = status !== "idle";

  return (
    <>
      <section className="hero-area" aria-label="Truth Search">
        <img src="/hero-banner.png" alt="Hand-drawn church community gathered in front of a chapel" />
      </section>

      <form className="search-form" onSubmit={handleSubmit}>
        <label htmlFor="search-query">Search the truth archive</label>
        <div className="search-row">
          <input
            id="search-query"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Try foot washing, baptism, or Sabbath"
          />
          <SourceFilterMenu
            selectedSourceFilters={selectedSourceFilters}
            onChange={setSelectedSourceFilters}
          />
          <button type="submit">Search</button>
        </div>
      </form>

      {!hasActiveSearch ? <BasicBeliefs onSelect={(belief) => void runSearch(belief)} /> : null}

      <SearchResults
        errorMessage={errorMessage}
        bookIntroduction={bookIntroduction}
        featuredResults={featuredResults}
        guideTopics={guideTopics}
        query={query}
        resultCount={resultCount}
        results={results}
        selectedSourceFilters={selectedSourceFilters}
        status={status}
        onOpenChunk={onOpenChunk}
      />

      {hasActiveSearch ? <BasicBeliefs onSelect={(belief) => void runSearch(belief)} /> : null}

      <SearchFooter />
    </>
  );
}

function SourceFilterMenu({
  selectedSourceFilters,
  onChange
}: {
  selectedSourceFilters: SourceFilterId[];
  onChange: (sourceFilters: SourceFilterId[]) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const normalizedFilters = normalizeSourceFilters(selectedSourceFilters);
  const hasActiveFilters = !normalizedFilters.includes("all");

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handlePointerDown(event: MouseEvent) {
      if (event.target instanceof Node && menuRef.current?.contains(event.target)) {
        return;
      }

      setIsOpen(false);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }
    function handleSubmit() {
      setIsOpen(false);
    }

    const form = menuRef.current?.closest("form");
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    form?.addEventListener("submit", handleSubmit);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      form?.removeEventListener("submit", handleSubmit);
    };
  }, [isOpen]);

  return (
    <div className="source-filter-menu" ref={menuRef}>
      <button
        className={hasActiveFilters ? "source-filter-trigger active" : "source-filter-trigger"}
        type="button"
        aria-label="Filter sources"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((current) => !current)}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" focusable="false">
          <path d="M4 6h16M7 12h10M10 18h4" />
        </svg>
        {hasActiveFilters ? <span className="source-filter-dot" aria-hidden="true" /> : null}
      </button>

      {isOpen ? (
        <div className="source-filter-dropdown" role="menu" aria-label="Source filters">
          <p>Filter sources:</p>
          {SOURCE_FILTERS.map((filter) => (
            <label key={filter.id} className="source-filter-option" role="menuitemcheckbox" aria-checked={normalizedFilters.includes(filter.id)}>
              <input
                type="checkbox"
                checked={normalizedFilters.includes(filter.id)}
                onChange={() => onChange(toggleSourceFilter(normalizedFilters, filter.id))}
              />
              <span>{filter.label}</span>
            </label>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function SearchFooter() {
  return (
    <footer className="search-footer">
      <p>Search results are imported source content, not generated commentary.</p>
    </footer>
  );
}

function BasicBeliefs({ onSelect }: { onSelect: (belief: string) => void }) {
  return (
    <section className="basic-beliefs" aria-label="Browse by doctrine">
      <div>
        <p className="eyebrow">Browse by doctrine</p>
      </div>
      <div className="belief-grid">
        {basicBeliefs.map((belief) => (
          <button key={belief} type="button" onClick={() => onSelect(belief)}>
            {belief}
          </button>
        ))}
      </div>
    </section>
  );
}

type SearchResultsProps = {
  errorMessage: string;
  bookIntroduction: BibleBookIntroduction | null;
  featuredResults: SearchResult[];
  guideTopics: BibleStudyGuideTopic[];
  query: string;
  resultCount: number;
  results: SearchResult[];
  selectedSourceFilters: SourceFilterId[];
  status: LoadStatus;
  onOpenChunk: (chunkId: string, searchContext: SearchNavigationContext) => void;
};

function SearchResults({
  errorMessage,
  bookIntroduction,
  featuredResults,
  guideTopics,
  query,
  resultCount,
  results,
  selectedSourceFilters,
  status,
  onOpenChunk
}: SearchResultsProps) {
  const normalizedSourceFilters = normalizeSourceFilters(selectedSourceFilters);
  const hasActiveSourceFilters = !normalizedSourceFilters.includes("all");
  const sourceFilterSummary = getSourceFilterLabels(normalizedSourceFilters).join(" and ");

  if (status === "idle") {
    return null;
  }

  if (status === "loading") {
    return <p className="notice-state">Searching source material...</p>;
  }

  if (status === "error") {
    return <p className="notice-state notice-state-error">Could not search right now. {errorMessage}</p>;
  }

  if (!bookIntroduction && guideTopics.length === 0 && featuredResults.length === 0 && results.length === 0) {
    return (
      <p className="notice-state">
        {hasActiveSourceFilters
          ? "No results found in the selected sources. Switch back to all sources or try a related word."
          : "No results found. Try a related word or phrase from the source document."}
      </p>
    );
  }

  return (
    <section className="results" aria-label="Search results">
      <div className="results-summary">
        <h2>
          {resultCount} result{resultCount === 1 ? "" : "s"}
        </h2>
        <p>{hasActiveSourceFilters ? `Searching ${sourceFilterSummary}` : "Hybrid ranking from imported source chunks"}</p>
      </div>

      {guideTopics.length > 0 ? <GuideTopicsSection guideTopics={guideTopics} query={query} /> : null}

      {bookIntroduction && guideTopics.length === 0 ? <BookIntroductionCard introduction={bookIntroduction} /> : null}

      {featuredResults.length > 0 ? (
        <section className="featured-results" aria-label="Official IA source results">
          <div>
            <p className="eyebrow">Official source</p>
            <h2>Featured result</h2>
          </div>
          <div className="result-list">
            {featuredResults.map((result, index) => (
              <SearchResultCard
                key={`featured-${result.chunkId}`}
                result={result}
                resultCount={resultCount}
                resultIndex={index}
                query={query}
                sourceFilters={normalizedSourceFilters}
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
            sourceFilters={normalizedSourceFilters}
            onOpenChunk={onOpenChunk}
          />
        ))}
      </div>
    </section>
  );
}

function GuideTopicsSection({ guideTopics, query }: { guideTopics: BibleStudyGuideTopic[]; query: string }) {
  return (
    <section className="guide-topics-section" aria-label="Bible Study Guide topics">
      <div>
        <p className="eyebrow">Bible Study Guides</p>
        <h2>{query.trim()}</h2>
      </div>
      <div className="guide-topic-list">
        {guideTopics.map((topic) => (
          <article className="guide-topic-card" key={topic.id}>
            <div>
              <h3>{topic.topicTitle}</h3>
              <p className="source-line">{topic.passageLabel}</p>
            </div>
            {topic.sourceUrl ? (
              <a
                className="context-link"
                href={topic.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`View Bible Study Guide for ${topic.topicTitle}`}
              >
                View guide
              </a>
            ) : null}
          </article>
        ))}
      </div>
    </section>
  );
}

function BookIntroductionCard({ introduction }: { introduction: BibleBookIntroduction }) {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const previewFields = [
    ["Author", introduction.author],
    ["Recipients", introduction.recipients],
    ["Date", introduction.date],
    ["Purpose", introduction.purpose],
    ["Setting", introduction.setting]
  ] as const;
  const modalOnlyFields = [introduction.uniqueCharacteristics, introduction.centralVerse, introduction.survey];
  const hasPreviewContent = previewFields.some(([, value]) => Boolean(value));
  const previews = previewFields
    .filter((entry): entry is [typeof entry[0], string] => Boolean(entry[1]))
    .map(([label, value]) => {
      const truncated = truncateWords(value, 30);
      return {
        label,
        value: truncated,
        truncated: truncated !== value
      };
    });
  const shouldShowReadMore = previews.some((field) => field.truncated) || modalOnlyFields.some((value) => Boolean(value));

  return (
    <article className="book-introduction-card">
      <p className="eyebrow">Book introduction</p>
      <h3>{introduction.bibleBook}</h3>
      {hasPreviewContent ? (
        <dl className="book-introduction-preview">
          {previews.map((field) => (
            <div key={field.label}>
              <dt>{field.label}</dt>
              <dd>{field.value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="description">A full introduction is available for this book.</p>
      )}
      {shouldShowReadMore ? (
        <button ref={triggerRef} className="context-button" type="button" onClick={() => setIsOpen(true)}>
          Read more
        </button>
      ) : null}
      {isOpen ? (
        <BookIntroductionDialog
          introduction={introduction}
          onClose={() => {
            setIsOpen(false);
            window.setTimeout(() => triggerRef.current?.focus(), 0);
          }}
        />
      ) : null}
    </article>
  );
}

function BookIntroductionDialog({
  introduction,
  onClose
}: {
  introduction: BibleBookIntroduction;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const fields = [
    ["Author", introduction.author],
    ["Recipients", introduction.recipients],
    ["Date", introduction.date],
    ["Purpose", introduction.purpose],
    ["Setting", introduction.setting],
    ["Unique Characteristics", introduction.uniqueCharacteristics],
    ["Central Verse", introduction.centralVerse],
    ["Survey", introduction.survey]
  ] as const;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.setTimeout(() => dialogRef.current?.focus(), 0);

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
        return;
      }

      if (event.key !== "Tab" || !dialogRef.current) {
        return;
      }

      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        )
      ).filter((element) => !element.hasAttribute("disabled"));

      if (focusable.length === 0) {
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  return (
    <div className="dialog-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        ref={dialogRef}
        className="book-introduction-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="book-introduction-title"
        tabIndex={-1}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="dialog-header">
          <div>
            <p className="eyebrow">Book introduction</p>
            <h2 id="book-introduction-title">{introduction.bibleBook}</h2>
          </div>
          <button className="text-button" type="button" onClick={onClose} aria-label="Close book introduction">
            Close
          </button>
        </header>
        <div className="dialog-body">
          <dl className="book-introduction-full">
            {fields
              .filter((entry): entry is [typeof entry[0], string] => Boolean(entry[1]))
              .map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{renderParagraphs(value)}</dd>
                </div>
              ))}
          </dl>
          <div className="modal-source">
            <p className="eyebrow">Source</p>
            <p className="source-line">
              {introduction.sourceLabel}
              {introduction.sourceUrl ? (
                <>
                  {" "}
                  <a href={introduction.sourceUrl} target="_blank" rel="noreferrer">
                    Open source
                  </a>
                </>
              ) : null}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

function SearchResultCard({
  featured = false,
  onOpenChunk,
  query,
  result,
  resultCount,
  resultIndex,
  sourceFilters
}: {
  featured?: boolean;
  onOpenChunk: (chunkId: string, searchContext: SearchNavigationContext) => void;
  query: string;
  result: SearchResult;
  resultCount: number;
  resultIndex: number;
  sourceFilters: SourceFilterId[];
}) {
  const translationParts = getAiTranslationParts(result);
  const title = result.heading ?? result.topic ?? "Untitled section";

  return (
    <article className={featured ? "result-card featured-card" : "result-card"}>
      <div className="result-card-header">
        <div>
          {featured ? <span className="source-badge">Official source</span> : null}
          <h3>
            <span>{title}</span>
            {translationParts?.title ? <strong>{translationParts.title}</strong> : null}
          </h3>
          <p className="source-line">{formatSearchResultSourceLine(result)}</p>
        </div>
        <ScoreInfo result={result} />
      </div>

      <HighlightedExcerpt maxCharacters={420} text={result.excerpt} />

      <button
        className="context-button"
        type="button"
        onClick={() =>
          onOpenChunk(result.chunkId, {
            query,
            rank: resultIndex + 1,
            limit: resultCount || 20,
            sourceFilters
          })
        }
      >
        View details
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
                {chunk.excerpt ? (
                  <p className="excerpt plain">{truncateText(stripMarkdownForDisplay(chunk.excerpt), 360)}</p>
                ) : null}
                <ChunkTags chunk={chunk} />
                <button className="context-button" type="button" onClick={() => onOpenChunk(chunk.id)}>
                  View details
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
  const sourceUrl = detail ? getChunkExternalSourceUrl(detail.chunk) : null;
  const showSourceAction = detail ? shouldShowChunkSourceAction(detail.chunk) : false;
  const translationParts = detail ? getAiTranslationParts(detail.chunk) : null;
  const detailTitle = detail ? detail.chunk.heading ?? detail.chunk.topic ?? `Chunk ${detail.chunk.chunkIndex + 1}` : "";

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
            <h2>
              <span>{detailTitle}</span>
              {translationParts?.title ? <strong>{translationParts.title}</strong> : null}
            </h2>
            {searchContext ? (
              <p className="search-context-line">
                Result {searchContext.resultIndex} of {searchContext.resultCount} for <strong>{searchContext.query}</strong>
              </p>
            ) : null}
            <p className="source-line">
              {formatChunkSourceLine(detail.chunk, detail.document.title, [detail.document.documentType, detail.document.date])}
            </p>
            {showSourceAction
              ? sourceUrl
                ? (
                    <a className="context-link" href={sourceUrl} target="_blank" rel="noopener noreferrer">
                      View source
                    </a>
                  )
                : (
                    <button className="secondary-button" type="button" onClick={() => onOpenDocument(detail.document.id)}>
                      Open document
                    </button>
                  )
              : null}
          </div>

          <SourceLanguageTabs key={detail.chunk.id} chunkText={detail.chunk.chunkText} translationParts={translationParts} />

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
                  rank={getPreviousSearchResultRank(searchContext)}
                  result={searchContext.previousSearchResult}
                  onOpen={onOpenNearbySearch}
                />
                <NearbySearchResult
                  label="Next search result"
                  rank={getNextSearchResultRank(searchContext)}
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
        {formatSearchResultSourceLine(result)}
      </p>
      <HighlightedExcerpt maxCharacters={320} text={result.excerpt} />
      <ScoreInfo result={result} compact />
      <p className="result-meta">{result.sourceFileName}</p>
      <button className="context-button" type="button" onClick={() => onOpen(result, rank)}>
        Open
      </button>
    </article>
  );
}

function getPreviousSearchResultRank(searchContext: NonNullable<ChunkDetailResponse["searchContext"]>) {
  return searchContext.resultIndex > 1 ? searchContext.resultIndex - 1 : searchContext.resultCount;
}

function getNextSearchResultRank(searchContext: NonNullable<ChunkDetailResponse["searchContext"]>) {
  return searchContext.resultIndex < searchContext.resultCount ? searchContext.resultIndex + 1 : 1;
}

function ScoreInfo({ compact = false, result }: { compact?: boolean; result: SearchResult }) {
  const scoreParts = getScoreParts(result);

  return (
    <details className={compact ? "score-info compact" : "score-info"}>
      <summary aria-label="Show why this result appears">i</summary>
      <div className="score-popover">
        <p className="score-popover-title">Why this result appears</p>
        <p>{getScoreReason(result)}</p>
        {scoreParts.length > 0 ? (
          <div className="score-details" aria-label="Score details">
            {scoreParts.map((part) => (
              <span key={part.label}>
                {part.label} {part.value}
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </details>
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
      <p>{chunk.heading ?? chunk.topic ?? (chunk.excerpt ? stripMarkdownForDisplay(chunk.excerpt) : "Untitled section")}</p>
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

function HighlightedExcerpt({ maxCharacters = 320, text }: { maxCharacters?: number; text: string }) {
  const { segments, truncated } = truncateHighlightedText(stripMarkdownForDisplay(text), maxCharacters);

  return (
    <p className="excerpt">
      {segments.map((segment, index) =>
        segment.highlighted ? (
          <mark key={`${segment.text}-${index}`}>{segment.text}</mark>
        ) : (
          <span key={`${segment.text}-${index}`}>{segment.text}</span>
        )
      )}
      {truncated ? <span>...</span> : null}
    </p>
  );
}

function stripMarkdownForDisplay(text: string) {
  return text
    .replace(/\[([^\]]+)]\((https?:\/\/[^)\s]+)\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/(^|\s)#{1,6}\s+/g, "$1")
    .replace(/(^|\s)>\s+/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function renderParagraphs(text: string) {
  return text.split(/\n{2,}/).map((paragraph, index) => <p key={`${paragraph.slice(0, 20)}-${index}`}>{paragraph}</p>);
}

function renderSourceText(text: string) {
  const blocks = text
    .trim()
    .replace(/(^|\n)(#{1,6}\s+[^\n]+)(?=\n|$)/g, "\n\n$2\n\n")
    .replace(/(^|\n)((?:\d+\.\s+[^\n]+(?:\n|$))+)/g, "\n\n$2\n")
    .replace(/(^|\n)((?:[-*]\s+[^\n]+(?:\n|$))+)/g, "\n\n$2\n")
    .replace(/(^|\n)((?:>\s+[^\n]+(?:\n|$))+)/g, "\n\n$2\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .split(/\n{2,}/)
    .filter(Boolean);
  let headingIndex = 0;

  return blocks.map((block, index) => {
    const key = `${block.slice(0, 20)}-${index}`;
    const headingMatch = /^(#{1,6})\s+(.+)$/.exec(block);

    if (headingMatch) {
      const level = headingMatch[1].length;
      const content = headingMatch[2];
      const headingClassName = headingIndex > 0 ? "with-divider" : undefined;
      headingIndex += 1;

      if (level === 1) {
        return (
          <h1 key={key} className={headingClassName}>
            {renderInlineMarkdown(content)}
          </h1>
        );
      }

      if (level === 2) {
        return (
          <h2 key={key} className={headingClassName}>
            {renderInlineMarkdown(content)}
          </h2>
        );
      }

      if (level === 3) {
        return (
          <h3 key={key} className={headingClassName}>
            {renderInlineMarkdown(content)}
          </h3>
        );
      }

      return (
        <h4 key={key} className={headingClassName}>
          {renderInlineMarkdown(content)}
        </h4>
      );
    }

    if (block.startsWith("> ")) {
      return <blockquote key={key}>{renderInlineMarkdown(block.replace(/^>\s+/gm, ""))}</blockquote>;
    }

    if (/^[-*]\s+/m.test(block)) {
      return (
        <ul key={key}>
          {block
            .split("\n")
            .map((item) => item.replace(/^[-*]\s+/, "").trim())
            .filter(Boolean)
            .map((item) => (
              <li key={item}>{renderInlineMarkdown(item)}</li>
            ))}
        </ul>
      );
    }

    if (/^\d+\.\s+/m.test(block)) {
      return (
        <ol key={key}>
          {block
            .split("\n")
            .map((item) => item.replace(/^\d+\.\s+/, "").trim())
            .filter(Boolean)
            .map((item) => (
              <li key={item}>{renderInlineMarkdown(item)}</li>
            ))}
        </ol>
      );
    }

    return <p key={key}>{renderInlineMarkdown(block)}</p>;
  });
}

type AiTranslationParts = {
  body: string;
  label: string;
  title: string | null;
};

function SourceLanguageTabs({
  chunkText,
  translationParts
}: {
  chunkText: string;
  translationParts: AiTranslationParts | null;
}) {
  const [activeLanguage, setActiveLanguage] = useState<"english" | "chinese">(translationParts ? "english" : "chinese");

  if (!translationParts) {
    return <article className="source-text">{renderSourceText(chunkText)}</article>;
  }

  const isEnglishActive = activeLanguage === "english";

  return (
    <section className="language-tabs-panel" aria-label="Source language view">
      <div className="language-tabs" role="tablist" aria-label="Choose source language">
        <button
          aria-controls="source-language-english"
          aria-selected={isEnglishActive}
          className={isEnglishActive ? "active" : undefined}
          id="source-language-english-tab"
          role="tab"
          type="button"
          onClick={() => setActiveLanguage("english")}
        >
          English
        </button>
        <button
          aria-controls="source-language-chinese"
          aria-selected={!isEnglishActive}
          className={!isEnglishActive ? "active" : undefined}
          id="source-language-chinese-tab"
          role="tab"
          type="button"
          onClick={() => setActiveLanguage("chinese")}
        >
          Chinese
        </button>
      </div>

      <div
        aria-labelledby="source-language-english-tab"
        hidden={!isEnglishActive}
        id="source-language-english"
        role="tabpanel"
      >
        <p className="translation-label">
          <span>{translationParts.label}</span>
          <span className="translation-review-badge">
            <span aria-hidden="true" className="translation-review-badge-icon">
              ✓
            </span>
            Reviewed by admin
          </span>
        </p>
        <div className="source-text source-text-translation">{renderSourceText(translationParts.body)}</div>
      </div>

      <article
        aria-labelledby="source-language-chinese-tab"
        className="source-text"
        hidden={isEnglishActive}
        id="source-language-chinese"
        role="tabpanel"
      >
        {renderSourceText(chunkText)}
      </article>
    </section>
  );
}

function getAiTranslationParts(
  source: Pick<ChunkContext, "aiTranslationHeading" | "aiTranslationLanguage" | "aiTranslationText">
): AiTranslationParts | null {
  if (!source.aiTranslationText || source.aiTranslationLanguage !== "en") {
    return null;
  }

  return {
    body: source.aiTranslationText,
    label: "English translation (translated by AI)",
    title: source.aiTranslationHeading
  };
}

function renderInlineMarkdown(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)|`([^`]+)`|\*\*([^*]+)\*\*|\*([^*]+)\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text))) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    if (match[2] && match[3]) {
      nodes.push(
        <a key={`${match.index}-link`} href={match[3]} target="_blank" rel="noopener noreferrer">
          {match[2]}
        </a>
      );
    } else if (match[4]) {
      nodes.push(<code key={`${match.index}-code`}>{match[4]}</code>);
    } else if (match[5]) {
      nodes.push(<strong key={`${match.index}-strong`}>{match[5]}</strong>);
    } else if (match[6]) {
      nodes.push(<em key={`${match.index}-em`}>{match[6]}</em>);
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function truncateHighlightedText(text: string, maxCharacters: number) {
  const parts = text.split(/(\[\[|\]\])/);
  const segments: Array<{ highlighted: boolean; text: string }> = [];
  let highlighted = false;
  let remainingCharacters = maxCharacters;

  for (const part of parts) {
    if (part === "[[") {
      highlighted = true;
      continue;
    }

    if (part === "]]") {
      highlighted = false;
      continue;
    }

    if (!part) {
      continue;
    }

    if (remainingCharacters <= 0) {
      return { segments, truncated: true };
    }

    if (part.length <= remainingCharacters) {
      segments.push({ highlighted, text: part });
      remainingCharacters -= part.length;
      continue;
    }

    segments.push({
      highlighted,
      text: trimTrailingPunctuation(part.slice(0, remainingCharacters))
    });
    return { segments, truncated: true };
  }

  return { segments, truncated: false };
}

function truncateText(text: string, maxCharacters: number) {
  if (text.length <= maxCharacters) {
    return text;
  }

  return `${trimTrailingPunctuation(text.slice(0, maxCharacters))}...`;
}

function trimTrailingPunctuation(text: string) {
  return text.replace(/\s+/g, " ").replace(/[\s,;:.]+$/, "").trim();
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
  const sourcesParam = buildSourcesParam(searchContext.sourceFilters);

  if (sourcesParam) {
    params.set("sources", sourcesParam);
  }

  return `${path}?${params.toString()}`;
}

function buildSearchPath(query: string, sourceFilters: SourceFilterId[]) {
  const params = new URLSearchParams({ q: query });
  const sourcesParam = buildSourcesParam(sourceFilters);

  if (sourcesParam) {
    params.set("sources", sourcesParam);
  }

  return `/search?${params.toString()}`;
}

function buildSourcesParam(sourceFilters: SourceFilterId[]) {
  const normalizedSourceFilters = normalizeSourceFilters(sourceFilters);
  return normalizedSourceFilters.includes("all") ? "" : normalizedSourceFilters.join(",");
}

function parseSourceFiltersFromLocation(location: URL) {
  return normalizeSourceFilters(location.searchParams.get("sources"));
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

function formatSearchResultSourceLine(result: SearchResult) {
  return result.sourceLabel ?? `${result.documentTitle}${formatMetadata([result.documentType, result.meetingDate, result.documentDate])}`;
}

function formatChunkSourceLine(chunk: ChunkContext, fallbackTitle: string, metadataParts: Array<string | null>) {
  const sourceLine = getStringMetadata(chunk.metadata, "source_line") ?? getStringMetadata(chunk.metadata, "source_label");
  const profile = getStringMetadata(chunk.metadata, "profile");

  if (profile === "tjc_org_article") {
    return sourceLine ?? basicBeliefSourceLine;
  }

  if (profile === "offering_feast") {
    return sourceLine ?? offeringFeastSourceLine;
  }

  return sourceLine ?? `${fallbackTitle}${formatMetadata(metadataParts)}`;
}

function getChunkExternalSourceUrl(chunk: ChunkContext) {
  const sourceUrl = getStringMetadata(chunk.metadata, "source_url");
  const profile = getStringMetadata(chunk.metadata, "profile");

  if (profile === "tjc_org_article") {
    return sourceUrl ?? basicBeliefSourceUrl;
  }

  if (profile === "offering_feast") {
    return sourceUrl ?? offeringFeastSourceUrl;
  }

  return sourceUrl;
}

function shouldShowChunkSourceAction(chunk: ChunkContext) {
  return getStringMetadata(chunk.metadata, "profile") !== "pastor_proverbs_notes";
}

function getStringMetadata(metadata: Record<string, unknown>, key: string) {
  const value = metadata[key];
  return typeof value === "string" && value.trim().length > 0 ? value : null;
}

function formatScore(score: number) {
  return score.toFixed(2);
}

function getScoreParts(result: SearchResult) {
  const parts: Array<{ label: string; value: string }> = [];

  if (result.keywordScore > 0) {
    parts.push({
      label: "Keyword",
      value: formatScore(result.keywordScore)
    });
  }

  if (result.semanticScore > 0) {
    parts.push({
      label: "Semantic",
      value: formatScore(result.semanticScore)
    });
  }

  return parts;
}

function getScoreReason(result: SearchResult) {
  const hasKeywordScore = result.keywordScore > 0;
  const hasSemanticScore = result.semanticScore > 0;

  if (hasKeywordScore && hasSemanticScore) {
    return "This source matched words from your search and was also close in stored meaning, so both signals helped rank it.";
  }

  if (hasKeywordScore) {
    return "This source matched words from your search in its title, headings, keywords, or text.";
  }

  if (hasSemanticScore) {
    return "This source did not directly match the words, but the stored similarity data considered it related.";
  }

  return "This source was returned by the search ranking, but no separate score details were available.";
}
