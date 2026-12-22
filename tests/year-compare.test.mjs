import assert from "node:assert/strict";
import test from "node:test";

import { compareYears, getComparableEnd } from "../src/lib/year-compare.ts";

const note = (iso, rating = 0) => ({ createdAt: new Date(iso), rating });

test("a running year is compared with the same days of last year", () => {
  const now = new Date("2026-03-10T12:00:00+03:00");
  const result = compareYears(
    2026,
    [note("2026-01-05T10:00:00+03:00", 4), note("2026-03-10T09:00:00+03:00", 5)],
    [
      note("2025-02-01T10:00:00+03:00", 3),
      note("2025-03-10T23:59:00+03:00", 4),
      note("2025-03-11T00:00:00+03:00", 1),
      note("2025-11-02T10:00:00+03:00", 1),
    ],
    now
  );
  assert.equal(result.partial, true);
  assert.deepEqual(result.previous, { totalPosts: 2, avgRating: 3.5, activeMonths: 2 });
  assert.deepEqual(result.current, { totalPosts: 2, avgRating: 4.5, activeMonths: 2 });
  // The month bars keep last year whole.
  assert.deepEqual(result.months[2], { previous: 2, current: 1 });
  assert.deepEqual(result.months[10], { previous: 1, current: 0 });
});

test("a finished year is compared with the whole year before", () => {
  const now = new Date("2026-03-10T12:00:00+03:00");
  const result = compareYears(
    2025,
    [note("2025-06-01T10:00:00+03:00")],
    [note("2024-12-31T23:30:00+03:00", 5)],
    now
  );
  assert.equal(result.partial, false);
  assert.equal(result.previousYear, 2024);
  assert.equal(result.previous.totalPosts, 1);
  assert.equal(result.months[11].previous, 1);
  assert.equal(result.current.avgRating, 0);
});

test("nothing last year means nothing to compare", () => {
  assert.equal(compareYears(2026, [note("2026-01-05T10:00:00+03:00")], []), null);
});

test("the leap day stops at 28 February", () => {
  const { end } = getComparableEnd(2028, new Date("2028-02-29T12:00:00+03:00"));
  assert.equal(end.toISOString(), new Date("2027-03-01T00:00:00+03:00").toISOString());
});
