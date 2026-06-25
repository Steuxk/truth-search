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
