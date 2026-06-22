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
