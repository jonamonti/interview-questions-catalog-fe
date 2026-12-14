// @vitest-environment node
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "vitest";
import {
  descriptionFrom,
  HOME_DESCRIPTION,
  HOME_TITLE,
  plainText,
  titleFor,
} from "./meta.ts";

describe("titleFor", () => {
  it("puts the page first and the site name after it", () => {
    assert.equal(
      titleFor("Which SQL joins do you know?"),
      "Which SQL joins do you know? · Questions I got asked",
    );
  });
});

describe("plainText", () => {
  it("removes code marks, emphasis and heading marks", () => {
    assert.equal(
      plainText("Use `INNER JOIN` and **LEFT** joins, _not_ ~~this~~."),
      "Use INNER JOIN and LEFT joins, not this.",
    );
  });

  it("keeps the text of links and images, not their addresses", () => {
    assert.equal(
      plainText(
        "See [the docs](https://example.com/a?b=c) and ![a chart](x.png).",
      ),
      "See the docs and a chart.",
    );
  });

  it("collapses line breaks and repeated spaces", () => {
    assert.equal(plainText("one\n\ntwo   three"), "one two three");
  });
});

describe("descriptionFrom", () => {
  it("returns a short text as it is", () => {
    assert.equal(descriptionFrom("A short answer."), "A short answer.");
  });

  it("cuts a long text at a word, within 155 characters, with an ellipsis", () => {
    const long = "word ".repeat(80);
    const result = descriptionFrom(long);
    assert.ok(result.length <= 155, `length ${result.length}`);
    assert.ok(result.endsWith("…"));
    assert.ok(!result.slice(0, -1).endsWith(" "));
    assert.ok(!/wor…$/.test(result), "does not cut inside a word");
  });

  it("does not leave a comma or a dash before the ellipsis", () => {
    const text = `${"a".repeat(140)} - and then more words follow here`;
    assert.ok(!/[,;:\-–] ?…$/.test(descriptionFrom(text)));
  });

  it("works on a real lead", () => {
    const lead =
      "A join combines rows from two tables into one result, usually by matching a foreign key to a primary key. The ones to know are `INNER JOIN`, the outer joins (`LEFT`, `RIGHT` and `FULL`) and `CROSS JOIN`, plus the self join.";
    const result = descriptionFrom(lead);
    assert.ok(result.startsWith("A join combines rows from two tables"));
    assert.ok(!result.includes("`"));
    assert.ok(result.length <= 155);
  });
});

// index.html is what a visitor sees before the Worker and the app change it, and
// what a crawler sees when the API is down: it must say the same as the code.
describe("index.html", () => {
  const html = readFileSync(resolve(import.meta.dirname, "../../index.html"), {
    encoding: "utf8",
  });

  it("has the home title", () => {
    assert.ok(html.includes(`<title>${HOME_TITLE}</title>`));
  });

  it("has the home description, also for the share previews", () => {
    const count = html.split(`content="${HOME_DESCRIPTION}"`).length - 1;
    // description, og:description, twitter:description
    assert.equal(count, 3);
  });
});
