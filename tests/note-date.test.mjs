import assert from "node:assert/strict";
import test from "node:test";

import { formatNoteDate } from "../src/lib/note-date.ts";

test("formatNoteDate spells out a calendar day with the full Turkish month", () => {
  assert.equal(formatNoteDate("2026-11-05"), "5 Kasım 2026");
  assert.equal(formatNoteDate("2025-01-31"), "31 Ocak 2025");
});

test("formatNoteDate keeps anything that isn't a real YYYY-MM-DD day as typed", () => {
  assert.equal(formatNoteDate("2026-02-31"), "2026-02-31");
  assert.equal(formatNoteDate("Yaz 2024"), "Yaz 2024");
  assert.equal(formatNoteDate(""), "");
  assert.equal(formatNoteDate(null), "");
});
