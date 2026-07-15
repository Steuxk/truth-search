import assert from "node:assert/strict";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { findTranslationForSourceBaseName, readTranslationMarkdownFiles } from "./importTjcSgBibleReadings.js";

describe("readTranslationMarkdownFiles", () => {
  it("loads AI translations from matching Markdown filenames", async () => {
    const readingsDirectory = await mkdtemp(path.join(os.tmpdir(), "tjc-sg-bible-readings-"));
    const translationsDirectory = path.join(readingsDirectory, "translations");
    await mkdir(translationsDirectory);
    await writeFile(path.join(translationsDirectory, "ezekiel-chapter-2.md"), "# Ezekiel Chapter 2\n\nTranslated text.");
    await writeFile(path.join(translationsDirectory, "ezekiel-chapter-3.html"), "<p>Ignore HTML translations.</p>");
    await writeFile(path.join(translationsDirectory, "empty.md"), "   ");

    const translations = await readTranslationMarkdownFiles(readingsDirectory);

    assert.deepEqual(translations, {
      "ezekiel-chapter-2": "# Ezekiel Chapter 2\n\nTranslated text."
    });
  });

  it("treats a missing translations folder as no translations", async () => {
    const readingsDirectory = await mkdtemp(path.join(os.tmpdir(), "tjc-sg-bible-readings-"));

    await assert.doesNotReject(readTranslationMarkdownFiles(readingsDirectory));
    assert.deepEqual(await readTranslationMarkdownFiles(readingsDirectory), {});
  });

  it("matches Chinese source filenames to English translation filenames without the language suffix", () => {
    assert.equal(
      findTranslationForSourceBaseName(
        {
          "daniel-chapter-1": "# Daniel Chapter 1\n\nEnglish translation."
        },
        "daniel-chapter-1-chinese"
      ),
      "# Daniel Chapter 1\n\nEnglish translation."
    );
  });
});
