/*
  A year next to the one before it. A running year is compared with the same stretch of last
  year (1 January up to this day), otherwise every March would look like a collapse.
  Days and months are Istanbul's, like every other bucket.
*/
import { getIstanbulDateParts, getIstanbulYearStart } from "./number-format";

const DAY_MS = 86_400_000;

export interface YearComparison {
  previousYear: number;
  /** True while the year is still running: `previous` then stops at the same calendar day. */
  partial: boolean;
  previous: { totalPosts: number; avgRating: number; activeMonths: number };
  current: { totalPosts: number; avgRating: number; activeMonths: number };
  /** Notes per month, January first; last year's months are whole even for a running year. */
  months: { previous: number; current: number }[];
}

export interface YearNote {
  createdAt: Date;
  rating: number;
}

/**
 * End (exclusive) of the stretch of `year - 1` that matches what has passed of `year`.
 * 29 February has no counterpart in the year before and stops at the 28th.
 */
export function getComparableEnd(year: number, now: Date): { end: Date; partial: boolean } {
  const today = getIstanbulDateParts(now);
  if (today.year !== year) return { end: getIstanbulYearStart(year), partial: false };
  const offset = Date.UTC(year - 1, 0, 1) - getIstanbulYearStart(year - 1).getTime();
  const isLeapDay = today.month === 1 && today.day === 29;
  const dayStart = isLeapDay
    ? Date.UTC(year - 1, 1, 28)
    : Date.UTC(year - 1, today.month, today.day);
  return { end: new Date(dayStart + DAY_MS - offset), partial: true };
}

function summarise(notes: readonly YearNote[]) {
  const rated = notes.filter((note) => note.rating > 0);
  const sum = rated.reduce((total, note) => total + note.rating, 0);
  return {
    totalPosts: notes.length,
    avgRating: rated.length > 0 ? Math.round((sum / rated.length) * 10) / 10 : 0,
    activeMonths: new Set(notes.map((note) => getIstanbulDateParts(note.createdAt).month)).size,
  };
}

/** Null when last year holds nothing to compare with. */
export function compareYears(
  year: number,
  current: readonly YearNote[],
  previous: readonly YearNote[],
  now: Date = new Date()
): YearComparison | null {
  if (previous.length === 0) return null;
  const { end, partial } = getComparableEnd(year, now);
  const months = Array.from({ length: 12 }, () => ({ previous: 0, current: 0 }));
  for (const note of previous) months[getIstanbulDateParts(note.createdAt).month].previous += 1;
  for (const note of current) months[getIstanbulDateParts(note.createdAt).month].current += 1;
  return {
    previousYear: year - 1,
    partial,
    previous: summarise(previous.filter((note) => note.createdAt < end)),
    current: summarise(current),
    months,
  };
}
