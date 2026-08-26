import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseProverbsNotesProfile } from "./proverbsNotesProfile.js";

describe("parseProverbsNotesProfile", () => {
  it("keeps every Proverbs chapter as exactly one chunk and merges repeated chapter headings", () => {
    const chapterMarkdown = Array.from({ length: 27 }, (_, index) => {
      const chapter = index + 5;
      const heading = `**箴言第${chapter}章**`;
      const duplicateHeading = chapter === 24 ? ["箴言第二十四章"] : [];
      const example =
        chapter === 5
          ? ["**22「人有智慧就有生命的泉源，愚昧人必被愚昧惩治。」**", "\\*你找到生命的泉源了吗？"]
          : chapter === 6
            ? [
                "## 1-2：为朋友作担保",
                "> 就被口头的承诺缠住",
                "- 这可能带来严重的后果.",
                "- 我们是存着好意去帮助人.",
                "1. **起初是心中恋慕美色** 第一道防线.",
                "2. **然后就会与妇人行淫** 罪的奴仆.",
                "2男大当婚,女大当嫁,各人当有自己的妻子."
              ]
          : chapter === 9
            ? [
                "【1-6】智慧的筵席.",
                "1:智慧建造房屋--智慧所建的房屋就是神的国.",
                "凿成七根柱子—表明神的教会是坚固的.",
                "2:设摆筵席—主常常用摆设筵席来比喻天国福音的恩典.",
                "宰杀牲畜--这个筵席的内容就是耶稣基督.",
                "[Matt22:1-22](https://example.test/matt22) The kingdom of heaven is like a wedding feast.",
                "调和旨酒--不是醉人的烈酒.",
                "Ephesian5:18 Do not be drunk with wine, but be filled with the Spirit.",
                "### [reference](https://example.test/ref) A linked outline heading, not note content",
                "【7-12】智慧面对各种迷失的人",
                "【13-18】敌智慧的真面目",
                "14-16:她坐在自己的家门口-他有自己的房屋.",
                "但她的筵席却是偷来的饮食.",
                "17:偷来的水是甜的-比喻人放纵情欲去偷情.",
                "是甜的,却是先甜后苦的."
              ]
          : chapter === 20
            ? [
                "**10两样的法码，两样的升斗，都为耶和华所憎恶。**",
                "**15有金子和许多珍珠（或译：红宝石），惟有知识的嘴乃为贵重的珍宝。**",
                "**17以虚谎而得的食物，人觉甘甜；但后来，他的口必充满尘沙。**",
                "**21起初速得的产业，终久却不为福。**",
                "**27人的灵是耶和华的灯，鉴察人的心腹。**",
                "**29强壮乃少年人的荣耀；白发为老年人的尊荣。**"
              ]
          : chapter === 23
            ? ["15我儿，你心若存智慧，我的心也甚欢喜。"]
          : chapter === 26
            ? ["27节说：你伤害人会自陷其中、自己被伤害。"]
          : chapter === 30
            ? [
                "**4:誰升天又降下來？誰包水在衣服裡？誰立定地的四極？他名叫什麼？他兒子名叫什麼？**",
                "誰包水在衣服裡:人所穿的衣服包不住水.",
                "誰立定地的四極:神叫地穩固.",
                "他名叫什麼?他兒子名叫什麼:舊約的人不知道神的兒子名叫耶穌.",
                "**13:有一宗人，眼目何其高傲.**",
                "这种人就是骄傲的人,眼目高傲-眼睛长在头顶上.",
                "**15-16:有四樣不知足的:陰間、石胎和火.**",
                "火:火也是不知足.",
                "**18-19:我所測不透的共有四樣:鷹在空中飛的道；蛇在磐石上爬的道；男與女交合的道.**",
                "鷹在空中飛的道:毫無蹤跡可尋.",
                "蛇在磐石上爬的道:毫無蹤跡可尋.",
                "男與女交合的道:指不正當的性行為,20:淫婦的道也是這樣:他吃了把嘴一擦就說:我沒有行惡.",
                "奸夫淫婦表面上毫不相干.",
                "**20-23:使地震動的有四樣:僕人作王,婢女接續主母.**",
                "僕人作王:這是不正常的事.",
                "婢女接續主母:聖經有這樣的例子-夏甲瞧不起撒拉."
              ]
          : [`第${chapter}章内容`, "第二段"];
      return [`## Proverbs ${chapter}`, heading, ...duplicateHeading, ...example].join("\n");
    }).join("\n");

    const parsed = parseProverbsNotesProfile({
      rawMarkdown: chapterMarkdown,
      sourceFilePath: "data/raw-documents/proverbs-notes/Proverbs.md",
      sourceFileName: "Proverbs.md",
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
    const chapter6 = parsed.chunks.find((chunk) => chunk.topic === "Proverbs 6")?.chunkText ?? "";
    assert.doesNotMatch(chapter6, /> 2男大当婚/);
    assert.equal(
      chapter6,
      [
        "## 1-2：为朋友作担保",
        "> 就被口头的承诺缠住",
        "这可能带来严重的后果.",
        "我们是存着好意去帮助人.",
        "起初是心中恋慕美色 第一道防线.",
        "然后就会与妇人行淫 罪的奴仆.",
        "2男大当婚,女大当嫁,各人当有自己的妻子."
      ].join("\n\n")
    );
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
          rawMarkdown: "**箴言第5章**\nOnly one chapter.",
          sourceFilePath: "Proverbs.md",
          sourceFileName: "Proverbs.md"
        }),
      /missing chapter content/
    );
  });
});
