import { FormEvent, useState } from "react";

const examples = ["foot washing", "baptism", "Lord's supper", "John 13", "Acts 2:38"];

export function App() {
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmittedQuery(query.trim());
  }

  return (
    <main className="app-shell">
      <section className="search-panel" aria-labelledby="page-title">
        <p className="eyebrow">Local source library</p>
        <h1 id="page-title">Truth Search</h1>
        <p className="intro">
          Search private research documents by source and context. The first
          working searches will arrive after the database and import checkpoints.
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
            <button key={example} type="button" onClick={() => setQuery(example)}>
              {example}
            </button>
          ))}
        </div>

        {submittedQuery ? (
          <p className="empty-state">
            Search UI captured <strong>{submittedQuery}</strong>. Backend search
            will be wired in a later checkpoint.
          </p>
        ) : null}
      </section>
    </main>
  );
}
