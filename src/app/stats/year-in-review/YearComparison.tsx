import type { YearComparison as Comparison } from "@/lib/year-compare";
import { formatRating } from "@/lib/number-format";

const MONTHS = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];

function signed(difference: number, format: (value: number) => string) {
  if (difference === 0) return "Aynı";
  return `${difference > 0 ? "+" : "−"}${format(Math.abs(difference))}`;
}

/* LAYOUT: three facts (this year big, last year and the difference under it), then twelve
   pairs of columns: last year pale, this year in the accent. Plain divs, no chart library. */
export function YearComparison({ year, data }: { year: number; data: Comparison }) {
  const { previous, current, previousYear, months, partial } = data;
  const peak = Math.max(1, ...months.flatMap((month) => [month.previous, month.current]));
  const count = (value: number) => String(value);
  const facts = [
    {
      label: "Not",
      now: count(current.totalPosts),
      before: count(previous.totalPosts),
      change: signed(current.totalPosts - previous.totalPosts, count),
    },
    {
      label: "Ortalama Puan",
      now: current.avgRating > 0 ? formatRating(current.avgRating) : "—",
      before: previous.avgRating > 0 ? formatRating(previous.avgRating) : "—",
      change:
        current.avgRating > 0 && previous.avgRating > 0
          ? signed(Math.round((current.avgRating - previous.avgRating) * 10) / 10, formatRating)
          : null,
    },
    {
      label: "Not Aldığın Ay",
      now: count(current.activeMonths),
      before: count(previous.activeMonths),
      change: signed(current.activeMonths - previous.activeMonths, count),
    },
  ];

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-12">
      <dl className="divide-y divide-[var(--border)] border-y border-[var(--border)]">
        {facts.map((fact) => (
          <div key={fact.label} className="flex items-end justify-between gap-4 py-4">
            <div>
              <dt className="text-[13px] font-medium text-[var(--text-muted)]">{fact.label}</dt>
              <dd className="dn-display mt-1.5 text-5xl leading-none tracking-[-0.02em] text-[var(--text-primary)] italic tabular-nums">
                {fact.now}
              </dd>
            </div>
            <dd className="pb-1 text-right text-[13px] leading-5 text-[var(--text-muted)] tabular-nums">
              {previousYear}: {fact.before}
              {fact.change && (
                <span className="block font-semibold text-[var(--text-primary)]">
                  {fact.change}
                </span>
              )}
            </dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-col rounded-[24px] border border-[var(--border)] bg-[var(--bg-card)] p-5 sm:p-6">
        <div className="mb-6 flex flex-wrap gap-x-5 gap-y-1 text-[13px] font-medium text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--text-faint)]" aria-hidden />
            {previousYear}
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-accent" aria-hidden />
            {year}
          </span>
        </div>
        <ol className="flex min-h-48 flex-1 items-stretch gap-1 sm:gap-2.5">
          {months.map((month, index) => (
            <li
              key={MONTHS[index]}
              className="flex min-w-0 flex-1 flex-col"
              title={`${MONTHS[index]}: ${previousYear} ${month.previous} not, ${year} ${month.current} not`}
            >
              <span className="sr-only">
                {MONTHS[index]}: {previousYear} yılında {month.previous}, {year} yılında{" "}
                {month.current} not
              </span>
              <span
                aria-hidden
                className="flex flex-1 items-end justify-center gap-[2px] border-b border-[var(--border)] sm:gap-1"
              >
                <span
                  className="w-1/2 max-w-3.5 rounded-t-[3px] bg-[var(--text-faint)]"
                  style={{ height: `${(month.previous / peak) * 100}%` }}
                />
                <span
                  className="w-1/2 max-w-3.5 rounded-t-[3px] bg-accent"
                  style={{ height: `${(month.current / peak) * 100}%` }}
                />
              </span>
              <span
                aria-hidden
                className="mt-2 text-center text-[11px] text-[var(--text-muted)] sm:text-[12px]"
              >
                <span className="sm:hidden">{MONTHS[index][0]}</span>
                <span className="hidden sm:inline">{MONTHS[index]}</span>
              </span>
            </li>
          ))}
        </ol>
        {partial && (
          <p className="mt-4 text-[12.5px] leading-5 text-[var(--text-muted)]">
            Soldaki sayılar iki yılın da bugüne kadarki kısmını karşılaştırır. Sütunlar{" "}
            {previousYear} yılının tamamını gösterir.
          </p>
        )}
      </div>
    </div>
  );
}
