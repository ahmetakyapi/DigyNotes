import { getIstanbulDateParts } from "./number-format";

/** "all" (every note), "12m" (this month and the eleven before it) or a calendar year. */
export type StatsPeriod = "all" | "12m" | number;

export const FIRST_STATS_YEAR = 2000;

/** Reads `?period=`; anything unknown, or a year outside 2000–this year, means "all". */
export function parseStatsPeriod(
  value: string | null | undefined,
  currentYear: number
): StatsPeriod {
  if (value === "12m") return "12m";
  if (!value || !/^\d{4}$/.test(value)) return "all";
  const year = Number(value);
  return year >= FIRST_STATS_YEAR && year <= currentYear ? year : "all";
}

export interface StatsMonth {
  /** "YYYY-MM" */
  key: string;
  year: number;
  /** 0-11 */
  month: number;
}

/**
 * Months on the monthly chart. A finished year has twelve, the running year stops at the
 * current month (empty future months would read as a drop), the rest show the last twelve.
 */
export function getStatsMonths(
  period: StatsPeriod,
  now: { year: number; month: number }
): StatsMonth[] {
  const isYear = typeof period === "number";
  const last = isYear && period !== now.year ? { year: period, month: 11 } : now;
  const count = isYear ? last.month + 1 : 12;
  return Array.from({ length: count }, (_, index) => {
    const absolute = last.year * 12 + last.month - (count - 1 - index);
    const year = Math.floor(absolute / 12);
    const month = absolute % 12;
    return { key: `${year}-${String(month + 1).padStart(2, "0")}`, year, month };
  });
}

/** Whether an instant falls in the period, by the Istanbul calendar. */
export function isInStatsPeriod(
  date: Date,
  period: StatsPeriod,
  now: { year: number; month: number }
): boolean {
  if (period === "all") return true;
  const { year, month } = getIstanbulDateParts(date);
  if (typeof period === "number") return year === period;
  const age = now.year * 12 + now.month - (year * 12 + month);
  return age >= 0 && age < 12;
}

export interface MonthSummary {
  /** The month with the most notes; the later one on a tie. */
  busiest: StatsMonth & { count: number };
  /** Months with at least one note. */
  active: number;
  /** Months the period covers so far; for "all" from the first note on. */
  span: number;
}

/**
 * Busiest and active months over the notes of a period. The monthly chart can't answer this
 * for "all": it only draws the last twelve months.
 */
export function summarizeMonths(
  dates: Date[],
  period: StatsPeriod,
  now: { year: number; month: number }
): MonthSummary | null {
  const counts = new Map<number, number>();
  for (const date of dates) {
    const { year, month } = getIstanbulDateParts(date);
    const absolute = year * 12 + month;
    counts.set(absolute, (counts.get(absolute) ?? 0) + 1);
  }
  if (counts.size === 0) return null;
  const [absolute, count] = Array.from(counts).reduce((best, item) =>
    item[1] > best[1] || (item[1] === best[1] && item[0] > best[0]) ? item : best
  );
  const month = absolute % 12;
  const year = Math.floor(absolute / 12);
  return {
    busiest: { key: `${year}-${String(month + 1).padStart(2, "0")}`, year, month, count },
    active: counts.size,
    span:
      period === "all"
        ? now.year * 12 + now.month - Math.min(...Array.from(counts.keys())) + 1
        : getStatsMonths(period, now).length,
  };
}

/** The weekday (0 = Sunday, as `Date.getUTCDay`) with the most notes, by the Istanbul calendar. */
export function getBusiestWeekday(dates: Date[]): { weekday: number; count: number } | null {
  if (dates.length === 0) return null;
  const counts = new Array<number>(7).fill(0);
  for (const date of dates) {
    const { year, month, day } = getIstanbulDateParts(date);
    counts[new Date(Date.UTC(year, month, day)).getUTCDay()] += 1;
  }
  const count = Math.max(...counts);
  return { weekday: counts.indexOf(count), count };
}
