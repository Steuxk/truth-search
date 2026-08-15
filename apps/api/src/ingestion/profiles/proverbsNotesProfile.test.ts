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
          : chapter === 6
            ? "<p>2男大当婚,女大当嫁,各人当有自己的妻子.</p>"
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
          : chapter === 20
            ? [
                '<p><span class="bold">10两样的法码，两样的升斗，都为耶和华所憎恶。</span></p>',
                '<p><span class="bold">15有金子和许多珍珠（或译：红宝石），惟有知识的嘴乃为贵重的珍宝。</span></p>',
                '<p><span class="bold">17以虚谎而得的食物，人觉甘甜；但后来，他的口必充满尘沙。</span></p>',
                '<p><span class="bold">21起初速得的产业，终久却不为福。</span></p>',
                '<p><span class="bold">27人的灵是耶和华的灯，鉴察人的心腹。</span></p>',
                '<p><span class="bold">29强壮乃少年人的荣耀；白发为老年人的尊荣。</span></p>'
              ].join("")
          : chapter === 23
            ? "<p>15我儿，你心若存智慧，我的心也甚欢喜。</p>"
          : chapter === 26
            ? "<p>27节说：你伤害人会自陷其中、自己被伤害。</p>"
          : chapter === 30
            ? [
                '<p><span class="bold">4:誰升天又降下來？誰包水在衣服裡？誰立定地的四極？他名叫什麼？他兒子名叫什麼？</span></p>',
                "<p>誰包水在衣服裡:人所穿的衣服包不住水.</p>",
                "<p>誰立定地的四極:神叫地穩固.</p>",
                "<p>他名叫什麼?他兒子名叫什麼:舊約的人不知道神的兒子名叫耶穌.</p>",
                '<p><span class="bold">13:有一宗人，眼目何其高傲.</span></p>',
                "<p>这种人就是骄傲的人,眼目高傲-眼睛长在头顶上.</p>",
                '<p><span class="bold">15-16:有四樣不知足的:陰間、石胎和火.</span></p>',
                "<p>火:火也是不知足.</p>",
                '<p><span class="bold">18-19:我所測不透的共有四樣:鷹在空中飛的道；蛇在磐石上爬的道；男與女交合的道.</span></p>',
                "<p>鷹在空中飛的道:毫無蹤跡可尋.</p>",
                "<p>蛇在磐石上爬的道:毫無蹤跡可尋.</p>",
                "<p>男與女交合的道:指不正當的性行為,20:淫婦的道也是這樣:他吃了把嘴一擦就說:我沒有行惡.</p>",
                "<p>奸夫淫婦表面上毫不相干.</p>",
                '<p><span class="bold">20-23:使地震動的有四樣:僕人作王,婢女接續主母.</span></p>',
                "<p>僕人作王:這是不正常的事.</p>",
                "<p>婢女接續主母:聖經有這樣的例子-夏甲瞧不起撒拉.</p>"
              ].join("")
          : `<p>第${chapter}章内容</p><p>第二段</p>`;
      return `<p>${heading}</p>${duplicateHeading}${example}`;
    }).join("");

    const parsed = parseProverbsNotesProfile({
      rawHtml: `<html><head><style>.bold{font-weight:700}</style></head><body>${chapterHtml}</body></html>`,
      sourceFilePath: "data/raw-documents/proverbs-notes/proverbs.html",
      sourceFileName: "proverbs.html",
      translations: {
        5: '# Proverbs 5\n\n22 “Whoever finds wisdom finds life.”\n\n*Have you found the fountain of life?\n\nExodus 23:8 And you shall take no bribe.\n\nExplanation.',
        6: [
          "# Proverbs Chapter 6",
          "## (1 - 5) A Well-Meaning Person Without Wisdom",
          "> **1–2: If you become a guarantor for a friend—**",
          "Practice self-discipline without damaging the Markdown.",
          "1. Humble yourself—do not delay.",
          "**4:** Make good use of the time.",
          "# B (20–35) Wisdom in Controlling Sexual Desire"
        ].join("\n\n")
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
    assert.equal(parsed.chunks.find((chunk) => chunk.topic === "Proverbs 6")?.aiTranslationHeading, "Proverbs Chapter 6");
    assert.equal(
      parsed.chunks.find((chunk) => chunk.topic === "Proverbs 6")?.aiTranslationText,
      [
        "## (1 - 5) A Well-Meaning Person Without Wisdom",
        "> **1–2: If you become a guarantor for a friend—**",
        "Practice self-discipline without damaging the Markdown.",
        "1. Humble yourself—do not delay.",
        "**4:** Make good use of the time.",
        "# B (20–35) Wisdom in Controlling Sexual Desire"
      ].join("\n\n")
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
    const chapter20 = parsed.chunks.find((chunk) => chunk.topic === "Proverbs 20")?.chunkText ?? "";
    for (const verse of [
      "10两样的法码，两样的升斗，都为耶和华所憎恶。",
      "15有金子和许多珍珠（或译：红宝石），惟有知识的嘴乃为贵重的珍宝。",
      "17以虚谎而得的食物，人觉甘甜；但后来，他的口必充满尘沙。",
      "21起初速得的产业，终久却不为福。",
      "27人的灵是耶和华的灯，鉴察人的心腹。",
      "29强壮乃少年人的荣耀；白发为老年人的尊荣。"
    ]) {
      assert.match(chapter20, new RegExp(`> ${verse.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));
    }
    assert.doesNotMatch(parsed.chunks.find((chunk) => chunk.topic === "Proverbs 6")?.chunkText ?? "", /> 2男大当婚/);
    assert.match(
      parsed.chunks.find((chunk) => chunk.topic === "Proverbs 23")?.chunkText ?? "",
      /> 15我儿，你心若存智慧，我的心也甚欢喜。/
    );
    assert.doesNotMatch(
      parsed.chunks.find((chunk) => chunk.topic === "Proverbs 26")?.chunkText ?? "",
      /> 27节说：你伤害人会自陷其中/
    );
    const chapter30 = parsed.chunks.find((chunk) => chunk.topic === "Proverbs 30")?.chunkText ?? "";
    assert.match(chapter30, /> 誰包水在衣服裡:\n\n人所穿的衣服包不住水\./);
    assert.match(chapter30, /> 誰立定地的四極:\n\n神叫地穩固\./);
    assert.match(chapter30, /> 他名叫什麼\?他兒子名叫什麼:\n\n舊約的人不知道神的兒子名叫耶穌\./);
    assert.match(chapter30, /> 鷹在空中飛的道:\n\n毫無蹤跡可尋\./);
    assert.match(chapter30, /> 蛇在磐石上爬的道:\n\n毫無蹤跡可尋\./);
    assert.match(chapter30, /> 火:\n\n火也是不知足\./);
    assert.match(
      chapter30,
      /> 男與女交合的道:\n\n指不正當的性行為\n\n> 20:淫婦的道也是這樣:他吃了把嘴一擦就說:我沒有行惡\./
    );
    assert.match(chapter30, /> 僕人作王:\n\n這是不正常的事\./);
    assert.match(chapter30, /> 婢女接續主母:\n\n聖經有這樣的例子-夏甲瞧不起撒拉\./);
    assert.doesNotMatch(chapter30, /> 这种人就是骄傲的人/);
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
