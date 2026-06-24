import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, it } from "node:test";
import { repositoryRoot } from "../ingestion/paths.js";
import { parseIaTrcResolutions } from "./iaTrcResolutions.js";

const fixturePath = path.resolve(
  repositoryRoot,
  "data/processed/cleaned/IA-TRC-Resolutions-English-2025-Edition.cleaned.txt"
);

describe("parseIaTrcResolutions", () => {
  it("detects handbook sections and top-level resolution units", async () => {
    const parsed = parseIaTrcResolutions(await readFile(fixturePath, "utf8"));

    assert.equal(parsed.stats.sectionsDetected, 6);
    assert.equal(parsed.stats.resolutionsDetected, 68);
    assert.deepEqual(
      parsed.sections.map((section) => [section.section_id, section.resolutions.length]),
      [
        ["11-1", 2],
        ["11-2", 18],
        ["11-3", 8],
        ["11-4", 14],
        ["11-5", 7],
        ["11-6", 19]
      ]
    );
  });

  it("keeps wrapped top-level titles together without promoting nested lists", async () => {
    const parsed = parseIaTrcResolutions(await readFile(fixturePath, "utf8"));
    const resolutionById = new Map(parsed.resolutions.map((resolution) => [resolution.resolution_id, resolution]));

    assert.equal(
      resolutionById.get("11-5-5")?.resolution_title,
      "If Someone Leaves the Church and Commites Sexual Immorality with a Non- believer of the Opposite Sex but l Later Repents, Receives the Holy Spirit and Becomes Fervent, Can This Believer Marry a Fellow Believer in the Lord?"
    );
    assert.equal(resolutionById.get("11-5-5")?.source_reference, "2015 WDC-11, TRC: 1");
    assert.equal(
      resolutionById.get("11-6-13")?.resolution_title,
      "TRC proposals resolved differently in GAs – If a person divorced before believing in the Lord, can this person marry in the Lord or be ordained as a minster?"
    );
    assert.equal(resolutionById.get("11-6-13")?.source_reference, "2021 WDC13-1, TRC 2021-Resolution: 2b");
    assert.equal(resolutionById.has("11-6-20"), false);
  });
});
