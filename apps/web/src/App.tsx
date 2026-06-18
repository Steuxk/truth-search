import { FormEvent, useState } from "react";
import { searchResponseSchema, type SearchResult } from "@truth-search/shared";

const examples = ["foot washing", "baptism", "Lord's supper", "John 13", "Acts 2:38"];
const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3001";

export function App() {
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [resultCount, setResultCount] = useState(0);
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await runSearch(query);
  }

  async function runSearch(nextQuery: string) {
    const trimmedQuery = nextQuery.trim();
    setQuery(nextQuery);

    if (!trimmedQuery) {
      setSubmittedQuery("");
      setResults([]);
      setResultCount(0);
      setStatus("idle");
      setErrorMessage("");
      return;
    }

    setSubmittedQuery(trimmedQuery);
    setStatus("loading");
    setErrorMessage("");

    try {
      const searchUrl = new URL("/search", apiBaseUrl);
      searchUrl.searchParams.set("q", trimmedQuery);

      const response = await fetch(searchUrl);

      if (!response.ok) {
        throw new Error(`Search failed with status ${response.status}`);
      }

      const data = searchResponseSchema.parse(await response.json());
      setResults(data.results);
      setResultCount(data.resultCount);
      setStatus("success");
    } catch (error) {
      setResults([]);
      setResultCount(0);
      setStatus("error");
      setErrorMessage(error instanceof Error ? error.message : "Search failed");
    }
  }

  return (
    <main className="app-shell">
      <section className="search-panel" aria-labelledby="page-title">
        <p className="eyebrow">Local source library</p>
        <h1 id="page-title">Truth Search</h1>
        <p className="intro">
          Search private research documents by source and context. Results come
          from imported document chunks and point back to their source files.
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
          query={submittedQuery}
          resultCount={resultCount}
          results={results}
          status={status}
        />
      </section>
    </main>
  );
}

type SearchResultsProps = {
  errorMessage: string;
  query: string;
  resultCount: number;
  results: SearchResult[];
  status: "idle" | "loading" | "success" | "error";
};

function SearchResults({ errorMessage, query, resultCount, results, status }: SearchResultsProps) {
  if (status === "idle") {
    return null;
  }

  if (status === "loading") {
    return <p className="notice-state">Searching sources for <strong>{query}</strong>...</p>;
  }

  if (status === "error") {
    return (
      <p className="notice-state notice-state-error">
        Could not search right now. {errorMessage}
      </p>
    );
  }

  if (results.length === 0) {
    return (
      <p className="notice-state">
        No results found for <strong>{query}</strong>. Try a related word or phrase from the source document.
      </p>
    );
  }

  return (
    <section className="results" aria-label="Search results">
      <div className="results-summary">
        <h2>{resultCount} result{resultCount === 1 ? "" : "s"}</h2>
        <p>Keyword matches for <strong>{query}</strong></p>
      </div>

      <div className="result-list">
        {results.map((result) => (
          <article className="result-card" key={result.chunkId}>
            <div className="result-card-header">
              <div>
                <h3>{result.heading ?? result.topic ?? "Untitled section"}</h3>
                <p className="source-line">
                  {result.documentTitle}
                  {result.documentType ? ` - ${result.documentType}` : ""}
                  {result.documentDate ? ` - ${result.documentDate}` : ""}
                </p>
              </div>
              <span className="rank">Score {formatRank(result.rank)}</span>
            </div>

            <HighlightedExcerpt text={result.excerpt} />

            <div className="result-meta">
              <span>{result.sourceFileName}</span>
              {result.matchedKeywords.length > 0 ? (
                <span>Matched keywords: {result.matchedKeywords.join(", ")}</span>
              ) : null}
            </div>

            <button className="context-button" type="button" disabled>
              Open context after Checkpoint 5
            </button>
          </article>
        ))}
      </div>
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

function formatRank(rank: number) {
  return rank.toFixed(3).replace(/0+$/, "").replace(/\.$/, "");
}
