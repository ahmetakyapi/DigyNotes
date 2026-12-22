import assert from "node:assert/strict";
import test from "node:test";

import { groupPostsByMonth } from "../src/components/posts-list/posts-diary.ts";

const note = (createdAt, isPinned = false) => ({ createdAt, isPinned });

test("notes fall under their Istanbul month", () => {
  // 21:30 UTC on 30 November is already 1 December in Istanbul.
  const groups = groupPostsByMonth([
    note("2026-12-20T10:00:00Z"),
    note("2026-11-30T21:30:00Z"),
    note("2026-11-30T20:00:00Z"),
  ]);
  assert.deepEqual(
    groups.map((g) => [g.label, g.items.map((i) => i.day)]),
    [
      ["Aralık 2026", [20, 1]],
      ["Kasım 2026", [30]],
    ]
  );
});

test("pinned notes lead in a group of their own, without a day", () => {
  const groups = groupPostsByMonth(
    [note("2026-01-02T10:00:00Z", true), note("2026-12-20T10:00:00Z")],
    { pinnedFirst: true }
  );
  assert.equal(groups[0].label, "Sabitlenenler");
  assert.equal(groups[0].items[0].day, null);
  assert.equal(groups[1].label, "Aralık 2026");
});

test("a broken date does not crash the list", () => {
  assert.equal(groupPostsByMonth([note("not-a-date")])[0].label, "Tarihsiz");
});
