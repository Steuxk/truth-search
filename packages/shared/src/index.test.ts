import assert from "node:assert/strict";
import { describe, it } from "node:test";
import * as contracts from "./index.js";

const uuid = "11111111-1111-4111-8111-111111111111";
const timestamp = "2026-06-22T12:00:00.000Z";

describe("shared API contracts", () => {
  it("accepts a source-traceable search response", () => {
    const parsed = contracts.searchResponseSchema.parse({
      query: "foot washing",
      resultCount: 1,
      bookIntroduction: {
        bibleBook: "Romans",
        author: "Paul",
        recipients: "The saints in Rome.",
        date: null,
        purpose: null,
        setting: null,
        uniqueCharacteristics: null,
        centralVerse: null,
        survey: null,
        sourceLabel: "Bible study guide, Romans",
        sourceFileName: "romans.html",
        sourceUrl: null
      },
      guideTopics: [
        {
          id: "romans-paul-and-the-gospel-romans-1-1-17",
          bibleBook: "Romans",
          topicTitle: "Paul and the Gospel",
          passageStartChapter: 1,
          passageStartVerse: 1,
          passageEndChapter: 1,
          passageEndVerse: 17,
          passageLabel: "Romans 1:1–17",
          sourceUrl: "https://bsg.tjc.org/tjc_bsg_lesson/romans-2/?guide_id=636",
          sourceFileName: null,
          sourceLabel: "Bible study guide, Romans 1:1–17",
          orderIndex: 2
        }
      ],
      featuredResults: [],
      results: [
        {
          chunkId: uuid,
          documentId: uuid,
          heading: "John 13",
          topic: "Foot washing",
          aiTranslationHeading: "John 13",
          aiTranslationText: "Translated source text.",
          aiTranslationLanguage: "en",
          documentTitle: "Study Notes",
          documentType: "markdown",
          documentDate: null,
          meetingDate: "April 2, 2006",
          excerpt: "A source excerpt with [[foot washing]] highlighted.",
          sourceFileName: "study.md",
          sourceType: null,
          sourceName: null,
          sourcePriority: null,
          sourceLabel: null,
          sourceUrl: null,
          matchedKeywords: ["foot washing"],
          rank: 0.75,
          keywordScore: 0.8,
          semanticScore: 0.4,
          combinedScore: 0.75,
          matchSource: "hybrid",
          scoreExplanation: "Keyword and semantic signals both contributed."
        }
      ]
    });

    assert.equal(parsed.results[0].documentTitle, "Study Notes");
    assert.equal(parsed.results[0].sourceFileName, "study.md");
    assert.equal(parsed.results[0].meetingDate, "April 2, 2006");
    assert.equal(parsed.bookIntroduction?.bibleBook, "Romans");
    assert.equal(parsed.guideTopics[0].topicTitle, "Paul and the Gospel");
  });

  it("coerces and bounds public query parameters", () => {
    assert.deepEqual(contracts.searchQuerySchema.parse({ q: "  baptism  ", limit: "3" }), {
      q: "baptism",
      limit: 3,
      sourceFilters: ["all"]
    });
    assert.deepEqual(contracts.searchQuerySchema.parse({ q: "baptism", sources: "bsg,tjc_org" }).sourceFilters, [
      "bsg",
      "tjc_org"
    ]);
    assert.deepEqual(contracts.searchQuerySchema.parse({ q: "baptism", sources: "" }).sourceFilters, ["all"]);

    assert.equal(contracts.searchQuerySchema.safeParse({ q: "", limit: 20 }).success, false);
    assert.equal(contracts.searchQuerySchema.safeParse({ q: "valid", limit: 51 }).success, false);
  });

  it("keeps source-filter mappings centralized and independent of display labels", () => {
    assert.deepEqual(contracts.SOURCE_FILTER_PROFILE_MAP.tr_minutes_usga, ["trc_meeting_minutes"]);
    assert.deepEqual(contracts.SOURCE_FILTER_PROFILE_MAP.tr_ia, ["ia_trc_resolutions"]);
    assert.deepEqual(contracts.SOURCE_FILTER_PROFILE_MAP.tjc_org, ["tjc_org_article", "offering_feast"]);
    assert.deepEqual(contracts.SOURCE_FILTER_PROFILE_MAP.tjc_sg, [
      "tjc_sg_belief",
      "tjc_sg_bible_reading",
      "tjc_sg_doctrine_article"
    ]);
    assert.deepEqual(contracts.SOURCE_FILTER_PROFILE_MAP.bsg, ["tjc_bible_study_guide"]);
    assert.deepEqual(contracts.SOURCE_FILTER_PROFILE_MAP.prs_note, ["pastor_proverbs_notes"]);
    assert.deepEqual(contracts.normalizeSourceFilters(["missing", "bsg"]), ["bsg"]);
    assert.deepEqual(contracts.normalizeSourceFilters(["missing"]), ["all"]);
    assert.deepEqual(contracts.normalizeSourceFilters(["all", "bsg"]), ["all"]);
  });

  it("normalizes source-filter selection state without allowing empty selection", () => {
    assert.deepEqual(contracts.normalizeSourceFilters(undefined), ["all"]);
    assert.deepEqual(contracts.toggleSourceFilter(["all"], "bsg"), ["bsg"]);
    assert.deepEqual(contracts.toggleSourceFilter(["bsg"], "tjc_org"), ["bsg", "tjc_org"]);
    assert.deepEqual(contracts.toggleSourceFilter(["bsg", "tjc_org"], "all"), ["all"]);
    assert.deepEqual(contracts.toggleSourceFilter(["bsg"], "bsg"), ["all"]);
    assert.equal(contracts.sourceFiltersAllowBsg(["all"]), true);
    assert.equal(contracts.sourceFiltersAllowBsg(["bsg"]), true);
    assert.equal(contracts.sourceFiltersAllowBsg(["tr_ia"]), false);
  });

  it("detects exact Bible-book introduction queries without matching longer searches", () => {
    assert.equal(contracts.detectBibleBookIntroductionQuery("Romans"), "Romans");
    assert.equal(contracts.detectBibleBookIntroductionQuery("romans"), "Romans");
    assert.equal(contracts.detectBibleBookIntroductionQuery(" ROMANS "), "Romans");
    assert.equal(contracts.detectBibleBookIntroductionQuery("1 Corinthians"), "1 Corinthians");
    assert.equal(contracts.detectBibleBookIntroductionQuery("1 cor"), "1 Corinthians");
    assert.equal(contracts.detectBibleBookIntroductionQuery("1 cor."), "1 Corinthians");
    assert.equal(contracts.detectBibleBookIntroductionQuery("1Corinthians"), "1 Corinthians");
    assert.equal(contracts.detectBibleBookIntroductionQuery("First Corinthians"), "1 Corinthians");
    assert.equal(contracts.detectBibleBookIntroductionQuery("2 cor"), "2 Corinthians");
    assert.equal(contracts.detectBibleBookIntroductionQuery("2 cor."), "2 Corinthians");
    assert.equal(contracts.detectBibleBookIntroductionQuery("Song of Songs"), "Song of Solomon");
    assert.equal(contracts.detectBibleBookIntroductionQuery("Romans 8"), null);
    assert.equal(contracts.detectBibleBookIntroductionQuery("faith in Romans"), null);
    assert.equal(contracts.detectBibleBookIntroductionQuery("Paul's message in Romans"), null);
    assert.equal(contracts.detectBibleBookIntroductionQuery("compare Romans and Galatians"), null);
  });

  it("normalizes common Bible-book abbreviations", () => {
    const cases = [
      ["Gen.", "Genesis"],
      ["Gn.", "Genesis"],
      ["Exod.", "Exodus"],
      ["Ex.", "Exodus"],
      ["Lev.", "Leviticus"],
      ["Lv.", "Leviticus"],
      ["Num.", "Numbers"],
      ["Nm.", "Numbers"],
      ["Deut.", "Deuteronomy"],
      ["Dt.", "Deuteronomy"],
      ["Josh.", "Joshua"],
      ["Jos.", "Joshua"],
      ["Jgs.", "Joshua"],
      ["Judg.", "Judges"],
      ["Jdg.", "Judges"],
      ["Ru.", "Ruth"],
      ["1 Sam.", "1 Samuel"],
      ["2 Sam.", "2 Samuel"],
      ["1 Kgs.", "1 Kings"],
      ["2 Kings", "2 Kings"],
      ["1 Chr.", "1 Chronicles"],
      ["2 Chron.", "2 Chronicles"],
      ["Ezr.", "Ezra"],
      ["Neh.", "Nehemiah"],
      ["Esth.", "Esther"],
      ["Jb.", "Job"],
      ["Ps.", "Psalms"],
      ["Pss.", "Psalms"],
      ["Prv.", "Proverbs"],
      ["Eccles.", "Ecclesiastes"],
      ["Song", "Song of Solomon"],
      ["Isa.", "Isaiah"],
      ["Jer.", "Jeremiah"],
      ["Lam.", "Lamentations"],
      ["Ezk.", "Ezekiel"],
      ["Ez", "Ezekiel"],
      ["Dn.", "Daniel"],
      ["Hos.", "Hosea"],
      ["Jl.", "Joel"],
      ["Am.", "Amos"],
      ["Ob.", "Obadiah"],
      ["Jon.", "Jonah"],
      ["Mi.", "Micah"],
      ["Na.", "Nahum"],
      ["Hb.", "Habakkuk"],
      ["Zep.", "Zephaniah"],
      ["Hg.", "Haggai"],
      ["Zec.", "Zechariah"],
      ["Ml.", "Malachi"],
      ["Matt.", "Matthew"],
      ["Mk.", "Mark"],
      ["Lk.", "Luke"],
      ["Jn.", "John"],
      ["Ac.", "Acts"],
      ["Ro.", "Romans"],
      ["1 Cor.", "1 Corinthians"],
      ["2 Cor.", "2 Corinthians"],
      ["Ga.", "Galatians"],
      ["Eph.", "Ephesians"],
      ["Phl.", "Philippians"],
      ["Php.", "Philippians"],
      ["Col.", "Colossians"],
      ["1Ts", "1 Thessalonians"],
      ["1 Thess.", "1 Thessalonians"],
      ["2Ts", "2 Thessalonians"],
      ["2 Thess.", "2 Thessalonians"],
      ["1Ti", "1 Timothy"],
      ["1 Tim.", "1 Timothy"],
      ["2Ti", "2 Timothy"],
      ["2 Tim.", "2 Timothy"],
      ["Tit.", "Titus"],
      ["Phm.", "Philemon"],
      ["Heb.", "Hebrews"],
      ["Jas.", "James"],
      ["1Pe", "1 Peter"],
      ["1 Pet.", "1 Peter"],
      ["2Pe", "2 Peter"],
      ["2 Pet.", "2 Peter"],
      ["1 Jn.", "1 John"],
      ["2 John", "2 John"],
      ["3 Jn.", "3 John"],
      ["Jud.", "Jude"],
      ["Rev.", "Revelation"],
      ["Apocalypse", "Revelation"]
    ] as const;

    for (const [alias, book] of cases) {
      assert.equal(contracts.normalizeBibleBookName(alias), book, alias);
    }
  });

  it("expands Bible-book abbreviations for full-text search matching", () => {
    assert.equal(contracts.expandBibleBookAliasesForSearchText("Gen. covenant"), "Genesis covenant");
    assert.equal(contracts.expandBibleBookAliasesForSearchText("1 Sam 3"), "1 Samuel 3");
    assert.equal(contracts.expandBibleBookAliasesForSearchText("2Cor comfort"), "2 Corinthians comfort");
    assert.equal(contracts.expandBibleBookAliasesForSearchText("Ga false gospel"), "Galatians false gospel");
    assert.equal(contracts.expandBibleBookAliasesForSearchText("Rev. trumpets"), "Revelation trumpets");
    assert.equal(contracts.expandBibleBookAliasesForSearchText("Is. prophecy"), "Isaiah prophecy");
    assert.equal(contracts.expandBibleBookAliasesForSearchText("Is 53"), "Isaiah 53");
    assert.equal(contracts.expandBibleBookAliasesForSearchText("truth is precious"), "truth is precious");
    assert.equal(contracts.expandBibleBookAliasesForSearchText("Am. judgment"), "Amos judgment");
    assert.equal(contracts.expandBibleBookAliasesForSearchText("I am searching"), "I am searching");
    assert.equal(contracts.expandBibleBookAliasesForSearchText("Romans 8"), "Romans 8");
  });

  it("truncates by whole words", () => {
    assert.equal(contracts.truncateWords("one two three", 3), "one two three");
    assert.equal(contracts.truncateWords("one two three four", 3), "one two three...");
    assert.equal(contracts.truncateWords("one two three... four", 3), "one two three...");
  });

  it("parses Bible chapter and verse search queries", () => {
    assert.deepEqual(contracts.parseBibleReferenceQuery("Romans 1"), {
      bibleBook: "Romans",
      startChapter: 1,
      startVerse: null,
      endChapter: 1,
      endVerse: null
    });
    assert.deepEqual(contracts.parseBibleReferenceQuery("Romans chapter 1"), contracts.parseBibleReferenceQuery("Romans 1"));
    assert.deepEqual(contracts.parseBibleReferenceQuery("Romans ch 1"), contracts.parseBibleReferenceQuery("Romans 1"));
    assert.deepEqual(contracts.parseBibleReferenceQuery("Romans 1:16"), {
      bibleBook: "Romans",
      startChapter: 1,
      startVerse: 16,
      endChapter: 1,
      endVerse: 16
    });
    assert.deepEqual(contracts.parseBibleReferenceQuery("Romans 1 verse 16"), contracts.parseBibleReferenceQuery("Romans 1:16"));
    assert.deepEqual(contracts.parseBibleReferenceQuery("Romans chapter 1 verse 16"), contracts.parseBibleReferenceQuery("Romans 1:16"));
    assert.deepEqual(contracts.parseBibleReferenceQuery("Romans 1:16-20"), {
      bibleBook: "Romans",
      startChapter: 1,
      startVerse: 16,
      endChapter: 1,
      endVerse: 20
    });
    assert.deepEqual(contracts.parseBibleReferenceQuery("Romans 1:20-2:3"), {
      bibleBook: "Romans",
      startChapter: 1,
      startVerse: 20,
      endChapter: 2,
      endVerse: 3
    });
    assert.equal(contracts.parseBibleReferenceQuery("Rom 1")?.bibleBook, "Romans");
    assert.equal(contracts.parseBibleReferenceQuery("1 Corinthians 13")?.bibleBook, "1 Corinthians");
    assert.equal(contracts.parseBibleReferenceQuery("1 cor 13")?.bibleBook, "1 Corinthians");
    assert.equal(contracts.parseBibleReferenceQuery("1 cor. 13")?.bibleBook, "1 Corinthians");
    assert.equal(contracts.parseBibleReferenceQuery("1Corinthians 13")?.bibleBook, "1 Corinthians");
    assert.equal(contracts.parseBibleReferenceQuery("First Corinthians 13")?.bibleBook, "1 Corinthians");
    assert.equal(contracts.parseBibleReferenceQuery("2 cor 1")?.bibleBook, "2 Corinthians");
    assert.equal(contracts.parseBibleReferenceQuery("2 cor. 1")?.bibleBook, "2 Corinthians");
    assert.equal(contracts.parseBibleReferenceQuery("top 5 lessons from Romans"), null);
    assert.equal(contracts.parseBibleReferenceQuery("Romans has 16 chapters"), null);
    assert.equal(contracts.parseBibleReferenceQuery("compare Romans and Galatians"), null);
  });

  it("detects Bible passage range overlap", () => {
    const topics = {
      paul: contracts.parseBiblePassageRange("1:1-17", "Romans"),
      judgment: contracts.parseBiblePassageRange("1:18-2:11", "Romans"),
      grace: contracts.parseBiblePassageRange("5:1-21", "Romans")
    };

    assert.ok(topics.paul);
    assert.ok(topics.judgment);
    assert.ok(topics.grace);

    const matchingTitles = (query: string) =>
      Object.entries(topics)
        .filter(([, topic]) => topic && contracts.bibleReferenceRangesOverlap(contracts.parseBibleReferenceQuery(query)!, topic))
        .map(([title]) => title);

    assert.deepEqual(matchingTitles("Romans 1"), ["paul", "judgment"]);
    assert.deepEqual(matchingTitles("Romans 1:16"), ["paul"]);
    assert.deepEqual(matchingTitles("Romans 1:18"), ["judgment"]);
    assert.deepEqual(matchingTitles("Romans 1:16-20"), ["paul", "judgment"]);
    assert.deepEqual(matchingTitles("Romans 2:5"), ["judgment"]);
    assert.deepEqual(matchingTitles("Romans 5"), ["grace"]);
  });

  it("keeps document and chunk context responses tied to source metadata", () => {
    const parsed = contracts.chunkDetailResponseSchema.parse({
      chunk: {
        id: uuid,
        documentId: uuid,
        chunkIndex: 0,
        heading: "Doctrine",
        topic: "Doctrine",
        chunkText: "Original source text.",
        aiTranslationHeading: "Doctrine",
        aiTranslationText: "Translated source text.",
        aiTranslationLanguage: "en",
        excerpt: "Original source text.",
        bibleReferences: ["John 13"],
        keywords: ["washing"],
        metadata: { page: 4 },
        createdAt: timestamp,
        updatedAt: timestamp
      },
      document: {
        id: uuid,
        title: "Document Title",
        sourceFileName: "document.md",
        sourceFilePath: "data/documents/document.md",
        documentType: "markdown",
        date: null,
        description: null,
        createdAt: timestamp,
        updatedAt: timestamp
      },
      previousChunk: null,
      nextChunk: null,
      searchContext: null
    });

    assert.equal(parsed.document.sourceFilePath, "data/documents/document.md");
    assert.deepEqual(parsed.chunk.bibleReferences, ["John 13"]);
  });

  it("does not export debug database viewer contracts", () => {
    assert.equal("databaseOverviewResponseSchema" in contracts, false);
    assert.equal("databaseTableResponseSchema" in contracts, false);
    assert.equal("databaseTableQuerySchema" in contracts, false);
  });
});
