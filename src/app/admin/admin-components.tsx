"use client";

import { useRef, useState } from "react";
import { CaretLeftIcon, CaretRightIcon, WarningIcon } from "@phosphor-icons/react";
import { ConfirmModal } from "@/components/ConfirmModal";
import type { AdminFeedback } from "./admin-types";

/* ─────────────────────────── helpers ───────────────────────── */

export function fmtShortDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("tr-TR", { day: "numeric", month: "short" });
}

export function fmtTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString("tr-TR", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function fmtNumber(n: number) {
  return n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);
}

/** Shared recharts axis tick style (muted, readable 12px). */
export const AXIS_TICK = {
  fill: "var(--text-muted)",
  fontSize: 12,
} as const;

/* ─────────────────────────── sub-components ────────────────── */

/* LAYOUT: KPI strip — one hairline-bordered rounded frame; cells divided by 1px hairlines
   (gap-px over a var(--border) backdrop).
   Each cell: mono index + label on top, big serif-italic number below. */
export function KpiStrip({ children }: { readonly children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[24px] border border-[var(--border)] bg-[var(--border)] sm:grid-cols-3 lg:grid-cols-6">
      {children}
    </div>
  );
}

export function KpiCard({
  value,
  label,
  sub,
}: {
  readonly value: number;
  readonly label: string;
  readonly sub?: string;
}) {
  return (
    <div className="group relative bg-[var(--bg-card)] px-5 py-5 transition-colors duration-300 ease-out-expo hover:bg-[var(--bg-raised)]">
      <p className="flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--text-muted)]">
        {label}
      </p>
      <div className="mt-3 flex items-baseline gap-1">
        <span className="dn-display text-[44px] leading-none tracking-[-0.02em] text-[var(--text-primary)] italic tabular-nums">
          {fmtNumber(value)}
        </span>
        {sub && <span className="text-sm text-[var(--text-muted)]">{sub}</span>}
      </div>
    </div>
  );
}

export function Card({
  title,
  children,
  action,
}: {
  readonly title: string;
  readonly children: React.ReactNode;
  readonly action?: React.ReactNode;
}) {
  return (
    <div className="h-full rounded-[24px] border border-[var(--border)] bg-[var(--bg-card)] p-5 transition-colors duration-300 ease-out-expo hover:border-[var(--text-faint)] sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
            {title}
          </h2>
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

export function WorkspaceGuide({
  eyebrow,
  title,
  description,
  cards,
}: {
  readonly eyebrow: string;
  readonly title: string;
  readonly description: string;
  readonly cards: readonly { label: string; text: string }[];
}) {
  return (
    <section className="rounded-[28px] border border-[var(--border)] bg-[var(--bg-card)] p-5 sm:p-6">
      <p className="text-[12.5px] font-medium text-[var(--gold)]">{eyebrow}</p>
      <h2 className="mt-3 text-xl font-bold tracking-[-0.02em] text-[var(--text-primary)] sm:text-2xl">
        {title}
      </h2>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--text-secondary)]">{description}</p>
      <div className="mt-5 grid overflow-hidden rounded-[20px] border border-[var(--border)] sm:grid-cols-3">
        {cards.map((card, i) => (
          <div
            key={card.label}
            className={`px-4 py-4 ${i > 0 ? "border-t border-[var(--border)] sm:border-t-0 sm:border-l" : ""}`}
          >
            <p className="text-[12.5px] font-medium text-[var(--text-muted)]">{card.label}</p>
            <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">{card.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function ActionFeedbackBanner({ feedback }: { readonly feedback: AdminFeedback }) {
  const palette =
    feedback.tone === "success"
      ? {
          frame: "border-accent/25 bg-accent/5",
          dot: "bg-accent",
          tag: "text-accent",
          label: "Tamam",
        }
      : feedback.tone === "warning"
        ? {
            frame: "border-accent-2/30 bg-accent-2/5",
            dot: "bg-accent-2",
            tag: "text-accent-2",
            label: "Dikkat",
          }
        : {
            frame: "border-danger/30 bg-danger/5",
            dot: "bg-danger",
            tag: "text-danger",
            label: "Hata",
          };

  return (
    <div className={`rounded-[20px] border px-5 py-4 ${palette.frame}`}>
      <div className="flex items-center gap-2.5">
        <span className={`h-1.5 w-1.5 rounded-full ${palette.dot}`} />
        <span className={`text-[12.5px] ${palette.tag} font-medium`}>{palette.label}</span>
        <p className="text-sm font-semibold text-[var(--text-primary)]">{feedback.title}</p>
      </div>
      <p className="mt-1.5 text-sm text-[var(--text-secondary)]">{feedback.detail}</p>
      {feedback.followUp && (
        <p className="mt-2 text-xs leading-5 text-[var(--text-muted)]">
          <span className="font-semibold">Sonraki Adım ·</span> {feedback.followUp}
        </p>
      )}
    </div>
  );
}

export const DarkTooltip = ({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string }>;
  label?: string;
}) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] px-3.5 py-2.5 text-xs">
      {label && <p className="mb-1.5 text-[12px] font-medium text-[var(--text-muted)]">{label}</p>}
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: p.color }} />
          <span className="text-[var(--text-secondary)]">{p.name}</span>
          <span className="dn-display ml-auto text-base leading-none text-[var(--text-primary)] italic tabular-nums">
            {p.value}
          </span>
        </div>
      ))}
    </div>
  );
};

export function Spinner() {
  return (
    <div className="flex h-40 items-center justify-center">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-[var(--border)] border-t-accent" />
    </div>
  );
}

export function RangePills<T extends string>({
  value,
  options,
  onChange,
}: {
  readonly value: T;
  readonly options: Record<T, string>;
  readonly onChange: (v: T) => void;
}) {
  return (
    <div className="scrollbar-hide inline-flex max-w-full items-center overflow-x-auto rounded-full border border-[var(--border)] bg-[var(--bg-card)] p-1">
      {(Object.entries(options) as [T, string][]).map(([k, label]) => (
        <button
          key={k}
          type="button"
          onClick={() => onChange(k)}
          aria-pressed={value === k}
          className={`min-h-10 shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-[12px] font-semibold whitespace-nowrap transition-colors duration-200 ease-out-expo active:scale-95 sm:min-h-8 ${
            value === k
              ? "bg-accent text-[var(--text-on-accent)]"
              : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function Pagination({
  page,
  totalPages,
  onPrev,
  onNext,
}: {
  readonly page: number;
  readonly totalPages: number;
  readonly onPrev: () => void;
  readonly onNext: () => void;
}) {
  if (totalPages <= 1) return null;
  const btn =
    "inline-flex cursor-pointer items-center gap-1.5 min-h-10 rounded-full border border-[var(--border)] px-3.5 py-1.5 text-xs sm:min-h-8 font-medium text-[var(--text-secondary)] transition-colors duration-200 hover:border-[var(--text-muted)] hover:text-[var(--text-primary)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-30";
  return (
    <div className="flex items-center justify-between border-t border-[var(--border)] px-4 py-3 sm:px-5">
      <span className="text-[12.5px] font-medium text-[var(--text-muted)]">
        Sayfa <span className="text-[var(--text-primary)]">{page}</span> / {totalPages}
      </span>
      <div className="flex gap-2">
        <button type="button" onClick={onPrev} disabled={page === 1} className={btn}>
          <CaretLeftIcon size={12} weight="bold" />
          Önceki
        </button>
        <button type="button" onClick={onNext} disabled={page === totalPages} className={btn}>
          Sonraki
          <CaretRightIcon size={12} weight="bold" />
        </button>
      </div>
    </div>
  );
}

/** The shared ConfirmModal for admin deletes, mounted only while a target is picked. */
export function ConfirmDelete({
  title,
  message,
  detail,
  onCancel,
  onConfirm,
  confirmLabel = "Evet, Sil",
}: {
  readonly title: React.ReactNode;
  readonly message: React.ReactNode;
  readonly detail: string;
  readonly onCancel: () => void;
  readonly onConfirm: () => void | Promise<unknown>;
  readonly confirmLabel?: string;
}) {
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);

  // One request per confirm: a double click must not send a second DELETE.
  const handleConfirm = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  return (
    <ConfirmModal
      isOpen
      onClose={onCancel}
      onConfirm={() => void handleConfirm()}
      isLoading={busy}
      title={title}
      message={message}
      confirmLabel={confirmLabel}
    >
      <p className="flex items-start gap-2.5 rounded-2xl border border-danger/25 bg-danger/8 px-4 py-3 text-[13px] leading-relaxed text-[var(--text-secondary)]">
        <WarningIcon
          size={17}
          weight="duotone"
          aria-hidden
          className="mt-0.5 shrink-0 text-[var(--danger)]"
        />
        {detail}
      </p>
    </ConfirmModal>
  );
}
