import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const srcDir = dirname(fileURLToPath(import.meta.url));

describe("App debug database viewer removal", () => {
  it("does not expose a Database tab or fetch database admin routes", async () => {
    const appSource = await readFile(join(srcDir, "App.tsx"), "utf8");

    assert.equal(appSource.includes("DatabaseView"), false);
    assert.equal(appSource.includes("showDatabaseViewer"), false);
    assert.equal(appSource.includes("/admin/database"), false);
    assert.equal(appSource.includes(">Database<"), false);
  });

  it("does not keep dead database table styles around", async () => {
    const styles = await readFile(join(srcDir, "styles.css"), "utf8");

    assert.equal(styles.includes(".database-table"), false);
    assert.equal(styles.includes(".database-toolbar"), false);
    assert.equal(styles.includes(".database-table-tabs"), false);
  });
});

describe("Bible Study Guide topic UI", () => {
  it("renders pinned guide topics with safe external links", async () => {
    const appSource = await readFile(join(srcDir, "App.tsx"), "utf8");

    assert.equal(appSource.includes("GuideTopicsSection"), true);
    assert.equal(appSource.includes("Bible Study Guides"), true);
    assert.equal(appSource.includes("View guide"), true);
    assert.equal(appSource.includes('target="_blank"'), true);
    assert.equal(appSource.includes('rel="noopener noreferrer"'), true);
  });

  it("keeps guide-topic styles separate from ordinary ranked result cards", async () => {
    const styles = await readFile(join(srcDir, "styles.css"), "utf8");

    assert.equal(styles.includes(".guide-topics-section"), true);
    assert.equal(styles.includes(".guide-topic-card"), true);
    assert.equal(styles.includes(".guide-topic-list"), true);
  });
});

describe("source text rendering", () => {
  it("does not hardcode belief article dividers to one sample heading", async () => {
    const appSource = await readFile(join(srcDir, "App.tsx"), "utf8");

    assert.equal(appSource.includes('content === "A Day of Rest"'), false);
    assert.equal(appSource.includes("headingIndex > 0 ? \"with-divider\""), true);
  });

  it("links known external source details through the shared View source CTA", async () => {
    const appSource = await readFile(join(srcDir, "App.tsx"), "utf8");

    assert.equal(appSource.includes("basicBeliefSourceLine"), true);
    assert.equal(appSource.includes("Basic belief, IA site"), true);
    assert.equal(appSource.includes("basicBeliefSourceUrl"), true);
    assert.equal(appSource.includes("https://tjc.org/intro-to-basic-beliefs/"), true);
    assert.equal(appSource.includes("offeringFeastSourceUrl"), true);
    assert.equal(appSource.includes("ContentDetail.aspx?ItemID=14133"), true);
    assert.equal(appSource.includes("sourceUrl ? ("), true);
    assert.equal(appSource.includes("View source"), true);
    assert.equal(appSource.includes('!== "pastor_proverbs_notes"'), true);
    assert.equal(appSource.includes("showSourceAction"), true);
  });

  it("renders common Markdown formatting in source details", async () => {
    const appSource = await readFile(join(srcDir, "App.tsx"), "utf8");
    const styles = await readFile(join(srcDir, "styles.css"), "utf8");

    assert.equal(appSource.includes("renderInlineMarkdown"), true);
    assert.equal(appSource.includes("<ol key={key}>"), true);
    assert.equal(appSource.includes("<strong"), true);
    assert.equal(appSource.includes("<code"), true);
    assert.equal(styles.includes(".source-text ol"), true);
    assert.equal(styles.includes(".source-text code"), true);
    assert.equal(styles.includes(".source-text blockquote + p"), true);
  });

  it("hides Markdown control characters in plain-text interface excerpts", async () => {
    const appSource = await readFile(join(srcDir, "App.tsx"), "utf8");

    assert.equal(appSource.includes("stripMarkdownForDisplay(text)"), true);
    assert.equal(appSource.includes('.replace(/(^|\\s)#{1,6}\\s+/g, "$1")'), true);
    assert.equal(appSource.includes('.replace(/(^|\\s)>\\s+/g, "$1")'), true);
    assert.equal(appSource.includes("truncateHighlightedText(stripMarkdownForDisplay(text), maxCharacters)"), true);
    assert.equal(appSource.includes("truncateText(stripMarkdownForDisplay(chunk.excerpt), 360)"), true);
  });

  it("defaults bilingual source chunks to the English AI translation tab", async () => {
    const appSource = await readFile(join(srcDir, "App.tsx"), "utf8");
    const styles = await readFile(join(srcDir, "styles.css"), "utf8");

    assert.equal(appSource.includes("SourceLanguageTabs"), true);
    assert.equal(appSource.includes("getAiTranslationParts"), true);
    assert.equal(appSource.includes("const translationParts = getAiTranslationParts(result);"), true);
    assert.equal(appSource.includes("aiTranslationHeading"), true);
    assert.equal(appSource.includes("aiTranslationText"), true);
    assert.equal(appSource.includes("extractLeadingMarkdownTitle"), false);
    assert.equal(appSource.includes('useState<"english" | "chinese">(translationParts ? "english" : "chinese")'), true);
    assert.equal(/>\s*English\s*</.test(appSource), true);
    assert.equal(/>\s*Chinese\s*</.test(appSource), true);
    assert.equal(appSource.includes("English translation (translated by AI)"), true);
    assert.equal(appSource.includes("Reviewed by admin"), true);
    assert.equal(styles.includes(".language-tabs"), true);
    assert.equal(styles.includes(".translation-review-badge"), true);
    assert.equal(styles.includes(".translation-review-badge-icon"), true);
    assert.equal(styles.includes(".result-card h3 strong"), true);
    assert.equal(styles.includes(".detail-header h2 strong"), true);
    assert.equal(styles.includes(".source-text-translation"), true);
  });
});

describe("source filter UI", () => {
  it("renders a subtle source-filter menu inside the search row", async () => {
    const appSource = await readFile(join(srcDir, "App.tsx"), "utf8");

    assert.equal(appSource.includes("SourceFilterMenu"), true);
    assert.equal(appSource.includes('aria-label="Filter sources"'), true);
    assert.equal(appSource.includes("Filter sources:"), true);
    assert.equal(appSource.includes("SOURCE_FILTERS.map"), true);
    assert.equal(appSource.includes('searchUrl.searchParams.set("sources"'), true);
    assert.equal(appSource.includes("parseSourceFiltersFromLocation"), true);
  });

  it("keeps source-filter styles compact and tied to the search bar", async () => {
    const styles = await readFile(join(srcDir, "styles.css"), "utf8");

    assert.equal(styles.includes(".source-filter-trigger"), true);
    assert.equal(styles.includes(".source-filter-dropdown"), true);
    assert.equal(styles.includes("grid-template-columns: 1fr auto auto"), true);
    assert.equal(styles.includes(".source-filter-dot"), true);
  });
});
