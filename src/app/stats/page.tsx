"use client";

/*
  LAYOUT: Personal stats — editorial, single column (max-w-6xl).
  ROW 1: shared PageHeader (14) with headline stats + "Yılın Özeti" pill.
  ROW 2: pull-quote — accent left rule, large statement, three hairline insights.
  ROW 3: KPI strip — four cells divided by hairlines, enormous serif-italic numbers.
  ROW 4: 2×2 chart grid in hairline cards; lavender primary, apricot secondary.
  (A third row of category / month / rated-share cards repeated the insights word for
  word and was dropped; so was the "(i) Kısaca" kicker above the statement.)
  MOTION: sections fade/rise in sequence (motion), disabled with reduced motion.
*/
import Link from "next/link";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import {
  ArrowClockwiseIcon,
  ArrowRightIcon,
  CalendarBlankIcon,
  ChartBarIcon,
  ClockCounterClockwiseIcon,
  InfinityIcon,
} from "@phosphor-icons/react";
import { getCategoryLabel } from "@/lib/categories";
import {
  getActiveMonthCount,
  getRecentMomentum,
  getShareLabel,
  getSparseDataLabel,
  getTopItem,
} from "@/lib/stats-insights";
import { PageHeader, Em } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatRating } from "@/lib/number-format";
import { Reveal } from "./Reveal";
import { NoteCalendar } from "@/components/stats/NoteCalendar";
import type { StatsData } from "./StatsCharts";

/* recharts is ~100 KB gzip: the chart grid loads on its own, so the page hydrates and
   asks for its numbers without waiting for it (the effect below preloads the chunk). */
const StatsCharts = dynamic(() => import("./StatsCharts"), {
  ssr: false,
  loading: () => (
    <div className="grid gap-5 lg:grid-cols-2">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="h-80 animate-pulse rounded-[24px] border border-[var(--border)] bg-[var(--bg-card)]"
        />
      ))}
    </div>
  ),
});

/* ── Constants ── */
const monoLabel = "text-[12.5px] text-[var(--text-muted)] font-medium";

function StatsHeader() {
  return (
    <PageHeader
      index="14"
      eyebrow="İstatistikler"
      title={
        <>
          Rakamlarla <Em>Notların</Em>
        </>
      }
      description="Ne kadar not aldığını, en çok neyi izleyip okuduğunu ve puanlarını gör."
      actions={
        <Link
          href="/stats/year-in-review"
          className="group inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--border)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] transition-colors duration-200 ease-out-expo hover:border-[var(--text-primary)] hover:text-[var(--text-primary)] active:scale-95"
        >
          <CalendarBlankIcon size={14} weight="duotone" />
          Yılın Özeti
          <ArrowRightIcon
            size={12}
            weight="bold"
            className="transition-transform duration-200 ease-out-expo group-hover:translate-x-0.5"
          />
        </Link>
      }
    />
  );
}

/* LAYOUT: one row of period pills under the masthead; it scrolls sideways on phones. */
function PeriodPills({
  years,
  period,
  onChange,
}: {
  years: number[];
  period: string;
  onChange: (period: string) => void;
}) {
  const options = [
    {
      value: "all",
      label: "Tüm Zamanlar",
      icon: <InfinityIcon size={16} weight="bold" aria-hidden />,
    },
    {
      value: "12m",
      label: "Son 12 Ay",
      icon: <ClockCounterClockwiseIcon size={16} weight="bold" aria-hidden />,
    },
    ...years.map((year) => ({ value: String(year), label: String(year), icon: null })),
  ];
  // An older year can sit past the edge of the row on a phone: bring it into view.
  const activeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const pill = activeRef.current;
    const row = pill?.parentElement;
    if (pill && row) row.scrollLeft = pill.offsetLeft - (row.clientWidth - pill.offsetWidth) / 2;
  }, [period]);

  return (
    <div
      role="group"
      aria-label="Dönem"
      className="relative -mx-4 mb-10 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
    >
      {options.map((option) => (
        <button
          key={option.value}
          ref={period === option.value ? activeRef : undefined}
          type="button"
          onClick={() => onChange(option.value)}
          aria-pressed={period === option.value}
          className={`inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full border px-4 text-[13.5px] font-semibold tabular-nums transition-colors duration-200 ease-out-expo active:scale-95 ${
            period === option.value
              ? "border-accent bg-accent text-[var(--text-on-accent)]"
              : "border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--text-muted)] hover:text-[var(--text-primary)]"
          }`}
        >
          {option.icon}
          {option.label}
        </button>
      ))}
    </div>
  );
}

function StatsSkeleton() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-10 h-16 w-80 animate-pulse rounded-2xl bg-[var(--bg-card)]" />
      <div className="mb-10 h-56 animate-pulse rounded-[24px] border border-[var(--border)] bg-[var(--bg-card)]" />
      <div className="mb-10 h-[120px] animate-pulse rounded-[24px] border border-[var(--border)] bg-[var(--bg-card)]" />
      <div className="grid gap-5 lg:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-80 animate-pulse rounded-[24px] border border-[var(--border)] bg-[var(--bg-card)]"
          />
        ))}
      </div>
    </main>
  );
}

/* ── Main Page ── */
export default function PersonalStatsPage() {
  return (
    <Suspense fallback={<StatsSkeleton />}>
      <PersonalStats />
    </Suspense>
  );
}

function PersonalStats() {
  const searchParams = useSearchParams();
  // The API answers with the period it really used, so a made-up value lands on "all".
  const requested = searchParams.get("period") ?? "all";
  const [data, setData] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // Start the chart chunk now, in parallel with the data request.
    void import("./StatsCharts");
    const controller = new AbortController();
    setLoading(true);
    fetch(`/api/users/me/stats?period=${encodeURIComponent(requested)}`, {
      signal: controller.signal,
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => {
        setData(payload);
        setLoading(false);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setData(null);
        setLoading(false);
      });
    return () => controller.abort();
  }, [requested, attempt]);

  // Shallow: Next keeps useSearchParams in step with the History API.
  const changePeriod = (next: string) => {
    window.history.pushState(null, "", next === "all" ? "/stats" : `/stats?period=${next}`);
  };

  const ratedCount = data?.ratingDistribution.reduce((total, item) => total + item.count, 0) ?? 0;
  const ratedShare =
    data && data.kpis.totalPosts > 0 ? Math.round((ratedCount / data.kpis.totalPosts) * 100) : 0;
  const topCategory = data?.categories[0];
  const strongestMonth =
    data && data.monthlySeries.length > 0
      ? data.monthlySeries.reduce((best, item) => (item.count > best.count ? item : best))
      : null;
  const topStatus = data?.statuses[0];
  const activeMonths = data ? getActiveMonthCount(data.monthlySeries) : 0;
  const recentMomentum = data ? getRecentMomentum(data.monthlySeries) : null;
  const topTag = data ? getTopItem(data.topTags) : null;
  const sparseDataLabel = data ? getSparseDataLabel(data.kpis.totalPosts, activeMonths) : null;

  /* The first load shows the skeleton; a period change keeps the old numbers, dimmed. */
  if (loading && !data) return <StatsSkeleton />;

  /* ── Error ── */
  if (!data) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="rounded-[24px] border border-[var(--border)] bg-[var(--bg-card)] px-6 py-16 text-center">
          <p className="text-sm text-[var(--text-muted)]">
            İstatistikler yüklenemedi. Biraz sonra tekrar dene.
          </p>
          <button
            type="button"
            onClick={() => setAttempt((value) => value + 1)}
            className="mt-5 inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-accent px-5 text-sm font-semibold text-[var(--text-on-accent)] transition-colors hover:bg-[var(--gold-light)]"
          >
            <ArrowClockwiseIcon size={16} weight="bold" aria-hidden />
            Tekrar Dene
          </button>
        </div>
      </main>
    );
  }

  /* ── Empty ── */
  if (data.allTimeTotal === 0) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <StatsHeader />
        <EmptyState
          icon={<ChartBarIcon size={22} weight="duotone" />}
          title={
            <>
              Henüz <Em>Notun</Em> Yok
            </>
          }
          description="İlk notunu eklediğinde istatistiklerin burada görünmeye başlar. Puan, durum ve etiket ekledikçe daha çok şey göreceksin."
          primary={{ label: "İlk Notunu Yaz", href: "/new-post" }}
        />
      </main>
    );
  }

  const isPastYear =
    typeof data.period === "number" && String(data.period) !== data.dailySeries?.today.slice(0, 4);
  const activePeriod = loading ? requested : String(data.period);
  const pills = <PeriodPills years={data.years} period={activePeriod} onChange={changePeriod} />;

  /* A period without notes, e.g. an old link: say so and keep the choices at hand. */
  if (data.kpis.totalPosts === 0) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <StatsHeader />
        {pills}
        <EmptyState
          icon={<ChartBarIcon size={22} weight="duotone" />}
          title={
            <>
              Bu Dönemde <Em>Not</Em> Yok
            </>
          }
          description="Yukarıdan başka bir dönem seçebilirsin."
        />
      </main>
    );
  }

  /* ── Main Content ── */
  return (
    <main
      aria-busy={loading}
      className={`mx-auto max-w-6xl px-4 py-10 transition-opacity duration-200 sm:px-6 ${loading ? "opacity-60" : ""}`}
    >
      <StatsHeader />
      {pills}

      {/* LAYOUT: editorial pull-quote — accent left rule, statement + supporting line, 3 hairline insights */}
      <Reveal order={0} className="mb-12">
        <blockquote className="border-l-2 border-accent pl-5 sm:pl-8">
          <p className="max-w-4xl text-[clamp(1.6rem,3.6vw,2.75rem)] leading-[1.08] font-bold tracking-[-0.035em] [text-wrap:balance] text-[var(--text-primary)]">
            {topCategory ? (
              <>
                En çok <Em>{getCategoryLabel(topCategory.name).toLocaleLowerCase("tr-TR")}</Em>{" "}
                kategorisinde not tutuyorsun
              </>
            ) : (
              <>
                Notların farklı kategorilere <Em>dağılmış</Em>
              </>
            )}
          </p>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-[var(--text-secondary)]">
            {strongestMonth
              ? `En çok not aldığın ay ${strongestMonth.monthLong ?? strongestMonth.month}: ${strongestMonth.count} not.`
              : "Aylık durumu görmek için biraz daha not gerekiyor."}{" "}
            {topTag
              ? `En sık kullandığın etiket #${topTag.name}.`
              : "Notlarına etiket ekledikçe en çok kullandıkların burada görünecek."}
          </p>
        </blockquote>

        <div className="mt-8 grid border-y border-[var(--border)] sm:grid-cols-3 sm:divide-x sm:divide-[var(--border)]">
          <InsightCell
            label="Not Aldığın Aylar"
            value={`${activeMonths}/${data.monthlySeries.length} ay`}
            detail={
              (isPastYear ? null : recentMomentum?.label) ??
              (isPastYear
                ? `${data.period} yılında en az bir not aldığın aylar.`
                : "Birkaç ay daha not ekledikçe değişimi burada göreceksin.")
            }
          />
          <InsightCell
            label="En Çok"
            value={
              topCategory
                ? `${getCategoryLabel(topCategory.name)} ${getShareLabel(topCategory.count, data.kpis.totalPosts)}`
                : "-"
            }
            detail={
              topCategory
                ? `${topCategory.count} notla en çok yazdığın kategori.`
                : "Henüz yeterli not yok."
            }
          />
          <InsightCell
            label="Puanlar"
            value={`%${ratedShare} puanlı`}
            detail={
              topStatus
                ? `En sık durum: ${topStatus.name.toLocaleLowerCase("tr-TR")}.`
                : "Puan verdikçe burada görünecek."
            }
          />
        </div>

        {sparseDataLabel && (
          <p className="mt-5 rounded-2xl border border-dashed border-[var(--border)] bg-[var(--bg-inset-soft)] px-4 py-3 text-xs leading-5 text-[var(--text-secondary)]">
            {sparseDataLabel}
          </p>
        )}
      </Reveal>

      {/* LAYOUT: KPI strip — 4 hairline-divided cells, oversized serif-italic numbers */}
      <Reveal order={1} className="mb-10">
        <div className="grid grid-cols-2 overflow-hidden rounded-[24px] border border-[var(--border)] bg-[var(--bg-card)] md:grid-cols-4">
          <KpiCell label="Toplam Not" value={data.kpis.totalPosts} accent />
          <KpiCell
            label="Ortalama Puan"
            value={data.kpis.avgRating > 0 ? formatRating(data.kpis.avgRating) : "—"}
          />
          {data.period === "all" ? (
            <KpiCell label="Bu Yıl" value={data.kpis.postsThisYear} />
          ) : (
            <KpiCell
              label="Aylık Ortalama"
              value={formatRating(
                Math.round((data.kpis.totalPosts / data.monthlySeries.length) * 10) / 10
              )}
            />
          )}
          <KpiCell label="Farklı Etiket" value={data.kpis.uniqueTags} />
        </div>
      </Reveal>

      {/* LAYOUT: Note calendar — a year of days as a GitHub-style grid (weeks across,
          Monday first), lavender steps by notes per day; active-day count on the right. */}
      {data.dailySeries && (
        <Reveal order={2} className="mb-10">
          <section className="rounded-[24px] border border-[var(--border)] bg-[var(--bg-card)] p-5 sm:p-7">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-[19px] font-bold tracking-[-0.025em] text-[var(--text-primary)]">
                  Not <Em>Takvimi</Em>
                </h2>
                <p className="mt-1 text-[13px] text-[var(--text-muted)]">
                  Son bir yılda not aldığın günler; koyulaştıkça o gün daha çok yazmışsın.
                </p>
              </div>
              <p className="text-[13px] font-medium text-[var(--text-secondary)]">
                <span className="dn-display mr-1.5 text-[26px] text-[var(--text-primary)] italic">
                  {data.dailySeries.days.length}
                </span>
                gün not aldın
              </p>
            </div>
            <NoteCalendar
              title="Son Bir Yılın Not Takvimi"
              data={data.dailySeries.days}
              end={data.dailySeries.today}
              weeks={53}
              levels={[0, 1, 2]}
            />
          </section>
        </Reveal>
      )}

      {/* ═══ Charts Grid ═══ (recharts loads lazily, see StatsCharts) */}
      <StatsCharts data={data} />
    </main>
  );
}

/* ══════════════════════════════════════════════
   Sub-Components
   ══════════════════════════════════════════════ */

function InsightCell({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="border-b border-[var(--border)] py-5 last:border-b-0 sm:border-b-0 sm:px-6 sm:first:pl-0 sm:last:pr-0">
      <p className={monoLabel}>{label}</p>
      <p className="dn-display mt-2 text-3xl leading-none tracking-[-0.01em] text-[var(--text-primary)] italic">
        {value}
      </p>
      <p className="mt-2.5 text-xs leading-5 text-[var(--text-muted)]">{detail}</p>
    </div>
  );
}

function KpiCell({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string | number;
  accent?: boolean;
}) {
  return (
    <div className="border-[var(--border)] p-5 sm:p-6 md:[&:not(:last-child)]:border-r [&:nth-child(-n+2)]:border-b md:[&:nth-child(-n+2)]:border-b-0 [&:nth-child(odd)]:border-r">
      <p className={monoLabel}>{label}</p>
      <p
        className={`dn-display mt-3 text-5xl leading-[0.9] tracking-[-0.02em] italic tabular-nums sm:text-6xl sm:leading-none ${
          accent ? "text-[var(--gold)]" : "text-[var(--text-primary)]"
        }`}
      >
        {value}
      </p>
    </div>
  );
}
