import assert from "node:assert/strict";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { readProverbsNoteTranslations } from "./importProverbsNotes.js";

describe("readProverbsNoteTranslations", () => {
  it("loads one optional Markdown translation per Proverbs chapter", async () => {
    const sourceDirectory = await mkdtemp(path.join(os.tmpdir(), "proverbs-notes-"));
    const translationsDirectory = path.join(sourceDirectory, "translations");
    await mkdir(translationsDirectory);
    await writeFile(path.join(translationsDirectory, "proverbs-chapter-5.md"), "# Proverbs 5\n\nTranslation.");
    await writeFile(path.join(translationsDirectory, "proverbs-chapter-32.md"), "Out of range.");
    await writeFile(path.join(translationsDirectory, "notes.md"), "Ignore.");

    assert.deepEqual(await readProverbsNoteTranslations(sourceDirectory), {
      5: "# Proverbs 5\n\nTranslation."
    });
  });

  it("treats a missing translations directory as no translations", async () => {
    const sourceDirectory = await mkdtemp(path.join(os.tmpdir(), "proverbs-notes-"));
    assert.deepEqual(await readProverbsNoteTranslations(sourceDirectory), {});
  });
});
