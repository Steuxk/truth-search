import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseOfferingFeast } from "./offeringFeast.js";

const fixture = `===== PAGE 1 =====
Offerings and Feasts Page A-1
Offering and Feast
I. Introduction:
1. The Bible was written for us (Rom 15:4; II Tim 3:15-17)
II. Summary of Offering
A. Meaning:
1. Removing woes and troubles in order to redeem from sin.
III. The meaning of the five sacrifices
A. Burnt Offering
1. Purpose:
a. For atonement (1:4; 16:24)
NYTS 2006, Baldwin Park, USA Jonathan Chou
===== PAGE 2 =====
Offerings and Feasts Page A-2
B. Grain Offering
1. Purpose: Offering with a pleasing aroma (2:2)
VI. Regulations of the Feasts
In the ancient times, God instructed that the Israelites must observe seven feasts.
A. Passover (Lev 23:4-5; Ex 12:1-14; Num 9:9-14)
1. Date: The dusk of fourteenth day of the first year.
B. Feast of the Unleavened Bread (Lev 23:6-8; Ex 12:12-20, 13:6)
1. Date: 21st day of the first month.
NYTS 2006, Baldwin Park, USA Jonathan Chou
`;

describe("parseOfferingFeast", () => {
  it("splits the outline into major sections and content units", () => {
    const parsed = parseOfferingFeast(fixture);

    assert.equal(parsed.documentTitle, "Offering and Feast");
    assert.equal(parsed.stats.sectionsDetected, 4);
    assert.deepEqual(
      parsed.sections.map((section) => [section.section_id, section.units.length]),
      [
        ["I", 1],
        ["II", 1],
        ["III", 2],
        ["VI", 3]
      ]
    );
    assert.deepEqual(
      parsed.units.map((unit) => unit.unit_title),
      [
        "Introduction",
        "Summary of Offering",
        "Burnt Offering",
        "Grain Offering",
        "Regulations of the Feasts",
        "Passover (Lev 23:4-5; Ex 12:1-14; Num 9:9-14)",
        "Feast of the Unleavened Bread (Lev 23:6-8; Ex 12:12-20, 13:6)"
      ]
    );
  });

  it("removes PDF headers and footers from unit text", () => {
    const parsed = parseOfferingFeast(fixture);
    const text = parsed.units.map((unit) => unit.text).join("\n");

    assert.equal(text.includes("Offerings and Feasts Page"), false);
    assert.equal(text.includes("NYTS 2006"), false);
  });

  it("allows Markdown heading markers around outline headings", () => {
    const parsed = parseOfferingFeast(`<!-- page: 1 -->
# Offering and Feast
## I. Introduction:
1. Intro text.
## III. The meaning of the five sacrifices
### A. Burnt Offering
1. Purpose:
a. For atonement.
### B. Grain Offering
1. Purpose.
`);

    assert.equal(parsed.stats.sectionsDetected, 2);
    assert.deepEqual(
      parsed.units.map((unit) => unit.unit_title),
      ["Introduction", "Burnt Offering", "Grain Offering"]
    );
    assert.equal(parsed.units[0]?.text.startsWith("## I. Introduction:"), true);
    assert.equal(parsed.units[1]?.text.startsWith("### A. Burnt Offering"), true);
  });
});
