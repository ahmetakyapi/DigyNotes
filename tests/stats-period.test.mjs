import assert from "node:assert/strict";
import test from "node:test";

import {
  getBusiestWeekday,
  getStatsMonths,
  isInStatsPeriod,
  parseStatsPeriod,
  summarizeMonths,
} from "../src/lib/stats-period.ts";

test("only known periods are accepted, the rest means every note", () => {
  assert.equal(parseStatsPeriod("12m", 2026), "12m");
  assert.equal(parseStatsPeriod("2025", 2026), 2025);
  for (const value of [null, "", "all", "2027", "1999", "2025x", "-2025", "20 5"]) {
    assert.equal(parseStatsPeriod(value, 2026), "all", String(value));
  }
});

test("a finished year has twelve months, the running one stops at this month", () => {
  const now = { year: 2026, month: 2 };
  assert.equal(getStatsMonths(2025, now).length, 12);
  assert.equal(getStatsMonths(2025, now)[0].key, "2025-01");
  assert.deepEqual(
    getStatsMonths(2026, now).map((item) => item.key),
    ["2026-01", "2026-02", "2026-03"]
  );
  const last = getStatsMonths("12m", now);
  assert.equal(last.length, 12);
  assert.equal(last[0].key, "2025-04");
  assert.equal(last[11].key, "2026-03");
});

test("notes are filed by the Istanbul calendar", () => {
  const now = { year: 2026, month: 2 };
  // 00:30 on 1 January in Istanbul is still 31 December in UTC.
  const newYear = new Date("2025-12-31T21:30:00Z");
  assert.equal(isInStatsPeriod(newYear, 2026, now), true);
  assert.equal(isInStatsPeriod(newYear, 2025, now), false);
  assert.equal(isInStatsPeriod(new Date("2025-04-01T00:00:00+03:00"), "12m", now), true);
  assert.equal(isInStatsPeriod(new Date("2025-03-31T23:59:00+03:00"), "12m", now), false);
  assert.equal(isInStatsPeriod(new Date("2001-01-01T12:00:00Z"), "all", now), true);
});

test("all time counts months older than the chart", () => {
  const now = { year: 2026, month: 11 };
  const may = Array.from({ length: 10 }, (_, i) => new Date(Date.UTC(2024, 4, i + 1, 12)));
  const summary = summarizeMonths([...may, new Date("2026-12-05T12:00:00Z")], "all", now);
  assert.equal(summary.busiest.key, "2024-05");
  assert.equal(summary.busiest.count, 10);
  assert.equal(summary.active, 2);
  assert.equal(summary.span, 32);
  assert.equal(summarizeMonths(may, 2024, now).span, 12);
  assert.equal(summarizeMonths([], "all", now), null);
});

test("the busiest weekday follows the Istanbul day", () => {
  // Friday 22:30 UTC is already Saturday in Istanbul.
  const saturday = new Date("2026-12-18T22:30:00Z");
  assert.deepEqual(getBusiestWeekday([saturday, new Date("2026-12-14T09:00:00Z"), saturday]), {
    weekday: 6,
    count: 2,
  });
  assert.equal(getBusiestWeekday([]), null);
});
