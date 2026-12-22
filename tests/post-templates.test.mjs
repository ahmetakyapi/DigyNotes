import assert from "node:assert/strict";
import test from "node:test";

import {
  applyTemplateToContent,
  getPostTemplate,
  isBlankOrTemplateContent,
} from "../src/lib/post-templates.ts";

/** What react-quill-new's onChange returns for the same document: every space as &nbsp;. */
const fromQuill = (html) =>
  html.replace(/>([^<]+)</g, (_, text) => `>${text.replaceAll(" ", "&nbsp;")}<`);

test("a template the writer never touched is recognised after Quill's rewrite", () => {
  for (const category of ["movies", "series", "game", "book", "travel", "other"]) {
    const { html } = getPostTemplate(category);
    assert.equal(isBlankOrTemplateContent(html), true, category);
    assert.equal(isBlankOrTemplateContent(fromQuill(html)), true, `${category} from Quill`);
  }
});

test("one word of one's own makes it a note", () => {
  const { html } = getPostTemplate("movies");
  assert.equal(
    isBlankOrTemplateContent(fromQuill(html).replace("</p>", "&nbsp;Sakin.</p>")),
    false
  );
});

test("an untouched template follows the category", () => {
  const applied = applyTemplateToContent(fromQuill(getPostTemplate("movies").html), "book", {
    previousContent: "",
  });
  assert.equal(applied.content, getPostTemplate("book").html);
  assert.equal(applied.undo.previousContent, "");
});
