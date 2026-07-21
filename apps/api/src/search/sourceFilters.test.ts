import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getSourceFilterProfiles, sourceFiltersAllowProfile } from "./sourceFilters.js";

describe("source search filters", () => {
  it("maps source-filter IDs to backend profile metadata", () => {
    assert.deepEqual(getSourceFilterProfiles(["all"]), []);
    assert.deepEqual(getSourceFilterProfiles(["bsg"]), ["tjc_bible_study_guide"]);
    assert.deepEqual(getSourceFilterProfiles(["prs_note"]), ["pastor_proverbs_notes"]);
    assert.deepEqual(getSourceFilterProfiles(["tjc_org"]), ["tjc_org_article", "offering_feast"]);
    assert.deepEqual(getSourceFilterProfiles(["tjc_sg"]), [
      "tjc_sg_belief",
      "tjc_sg_bible_reading",
      "tjc_sg_doctrine_article"
    ]);
    assert.deepEqual(getSourceFilterProfiles(["bsg", "tjc_org"]), [
      "tjc_bible_study_guide",
      "tjc_org_article",
      "offering_feast"
    ]);
  });

  it("treats all sources as unrestricted and specific filters as profile restrictions", () => {
    assert.equal(sourceFiltersAllowProfile(["all"], "ia_trc_resolutions"), true);
    assert.equal(sourceFiltersAllowProfile(["tr_ia"], "ia_trc_resolutions"), true);
    assert.equal(sourceFiltersAllowProfile(["tr_ia"], "tjc_bible_study_guide"), false);
    assert.equal(sourceFiltersAllowProfile(["tjc_org"], "offering_feast"), true);
    assert.equal(sourceFiltersAllowProfile(["prs_note"], "pastor_proverbs_notes"), true);
  });
});
