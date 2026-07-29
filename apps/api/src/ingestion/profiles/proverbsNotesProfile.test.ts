import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseProverbsNotesProfile } from "./proverbsNotesProfile.js";

describe("parseProverbsNotesProfile", () => {
  it("keeps every Proverbs chapter as exactly one chunk and merges repeated chapter headings", () => {
    const chapterHtml = Array.from({ length: 27 }, (_, index) => {
      const chapter = index + 5;
      const heading = chapter === 5 ? "&#31668;&#35328;&#31532;&#20116;&#31456;" : `箴言第${chapter}章`;
      const duplicateHeading = chapter === 24 ? "<p>箴言第二十四章</p>" : "";
      const example =
        chapter === 5
          ? '<p><span class="bold">22「人有智慧就有生命的泉源，愚昧人必被愚昧惩治。」</span></p><p>*你找到生命的泉源了吗？</p>'
          : chapter === 9
            ? [
                "<p>【1-6】智慧的筵席.</p>",
                "<p>1:智慧建造房屋--智慧所建的房屋就是神的国.</p>",
                "<p>凿成七根柱子&mdash;表明神的教会是坚固的.</p>",
                "<p>2:设摆筵席&mdash;主常常用摆设筵席来比喻天国福音的恩典.</p>",
                "<p>宰杀牲畜--这个筵席的内容就是耶稣基督.</p>",
                "<p>Matt22:1-22 The kingdom of heaven is like a wedding feast.</p>",
                "<p>调和旨酒--不是醉人的烈酒.</p>",
                "<p>Ephesian5:18 Do not be drunk with wine, but be filled with the Spirit.</p>",
                "<p>【7-12】智慧面对各种迷失的人</p>",
                "<p>【13-18】敌智慧的真面目</p>",
                "<p>14-16:她坐在自己的家门口-他有自己的房屋.</p>",
                "<p>但她的筵席却是偷来的饮食.</p>",
                "<p>17:偷来的水是甜的-比喻人放纵情欲去偷情.</p>",
                "<p>是甜的,却是先甜后苦的.</p>"
              ].join("")
          : `<p>第${chapter}章内容</p><p>第二段</p>`;
      return `<p>${heading}</p>${duplicateHeading}${example}`;
    }).join("");

    const parsed = parseProverbsNotesProfile({
      rawHtml: `<html><head><style>.bold{font-weight:700}</style></head><body>${chapterHtml}</body></html>`,
      sourceFilePath: "data/raw-documents/proverbs-notes/proverbs.html",
      sourceFileName: "proverbs.html",
      translations: {
        5: '# Proverbs 5\n\n22 “Whoever finds wisdom finds life.”\n\n*Have you found the fountain of life?\n\nExodus 23:8 And you shall take no bribe.\n\nExplanation.'
      }
    });

    assert.equal(parsed.chunks.length, 26);
    assert.equal(parsed.chunks.some((chunk) => chunk.topic === "Proverbs 17"), false);
    assert.equal(parsed.chunks[0]?.heading, "箴言第5章");
    assert.equal(
      parsed.chunks[0]?.chunkText,
      "> 22「人有智慧就有生命的泉源，愚昧人必被愚昧惩治。」\n\n你找到生命的泉源了吗？"
    );
    assert.equal(parsed.chunks[0]?.aiTranslationHeading, "Proverbs 5");
    assert.equal(
      parsed.chunks[0]?.aiTranslationText,
      '> 22 “Whoever finds wisdom finds life.”\n\nHave you found the fountain of life?\n\n> Exodus 23:8 And you shall take no bribe.\n\nExplanation.'
    );
    assert.equal(parsed.chunks.find((chunk) => chunk.topic === "Proverbs 24")?.metadata.chunk_part_count, 1);
    assert.equal(
      parsed.chunks.find((chunk) => chunk.topic === "Proverbs 9")?.chunkText,
      [
        "## 【1-6】智慧的筵席",
        "> 1:智慧建造房屋-",
        "智慧所建的房屋就是神的国.",
        "> 凿成七根柱子-",
        "表明神的教会是坚固的.",
        "> 2:设摆筵席-",
        "主常常用摆设筵席来比喻天国福音的恩典.",
        "> 宰杀牲畜-",
        "这个筵席的内容就是耶稣基督.",
        "> Matt22:1-22 The kingdom of heaven is like a wedding feast.",
        "> 调和旨酒-",
        "不是醉人的烈酒.",
        "> Ephesian5:18 Do not be drunk with wine, but be filled with the Spirit.",
        "## 【7-12】智慧面对各种迷失的人",
        "## 【13-18】敌智慧的真面目",
        "> 14-16:她坐在自己的家门口-",
        "他有自己的房屋.",
        "但她的筵席却是偷来的饮食.",
        "> 17:偷来的水是甜的-",
        "比喻人放纵情欲去偷情.",
        "是甜的,却是先甜后苦的."
      ].join("\n\n")
    );
    assert.equal(parsed.chunks.at(-1)?.metadata.profile, "pastor_proverbs_notes");
  });

  it("rejects an incomplete chapter range", () => {
    assert.throws(
      () =>
        parseProverbsNotesProfile({
          rawHtml: "<p>箴言第5章</p><p>Only one chapter.</p>",
          sourceFilePath: "proverbs.html",
          sourceFileName: "proverbs.html"
        }),
      /missing chapter content/
    );
  });
});
