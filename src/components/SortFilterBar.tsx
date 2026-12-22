"use client";
import React, { useEffect, useMemo, useState } from "react";
import { XIcon } from "@phosphor-icons/react";
import { useFocusTrap } from "@/hooks/useFocusTrap";

export type { SortOption, SortFilterState } from "@/lib/sort-filter-utils";
export {
  extractYearRange,
  createSortFilterState,
  hasActiveSortFilters,
  matchesAdvancedFilters,
  applySortFilter,
} from "@/lib/sort-filter-utils";

import type { SortOption, SortFilterState } from "@/lib/sort-filter-utils";
import { createSortFilterState } from "@/lib/sort-filter-utils";

interface SortFilterBarProps {
  value: SortFilterState;
  onChange: (val: SortFilterState) => void;
  totalCount: number;
  filteredCount: number;
  availableStatuses?: string[];
  defaultValue?: SortFilterState;
  inlineContent?: React.ReactNode;
  /** Told when the Filtreler dialog opens and closes; pass a stable callback (e.g. a state setter). */
  onAdvancedOpenChange?: (open: boolean) => void;
}

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "newest", label: "Yeni → Eski" },
  { value: "oldest", label: "Eski → Yeni" },
  { value: "rating_desc", label: "Puan ↓" },
  { value: "rating_asc", label: "Puan ↑" },
  { value: "az", label: "A → Z" },
  { value: "za", label: "Z → A" },
];

const MIN_RATING_OPTIONS = [
  { value: 0, label: "En az puan" },
  { value: 2, label: "2+" },
  { value: 3, label: "3+" },
  { value: 4, label: "4+" },
  { value: 4.5, label: "4,5+" },
];

const MAX_RATING_OPTIONS = [
  { value: 0, label: "En çok puan" },
  { value: 2.5, label: "2,5" },
  { value: 3, label: "3" },
  { value: 4, label: "4" },
  { value: 5, label: "5" },
];

export function SortFilterBar({
  value,
  onChange,
  totalCount,
  filteredCount,
  availableStatuses = [],
  defaultValue = createSortFilterState(),
  inlineContent,
  onAdvancedOpenChange,
}: SortFilterBarProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const trapRef = useFocusTrap(showAdvanced);
  const selectClass =
    "h-9 rounded-xl border border-[var(--border)] bg-[var(--surface-strong)] px-2.5 text-xs font-medium text-[var(--text-secondary)] outline-hidden transition-colors hover:border-accent/30 focus:border-accent/40 cursor-pointer sm:h-10 sm:min-w-[112px] sm:px-2.5";
  const inputClass =
    "h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-strong)] px-3 text-[16px] sm:text-xs font-medium text-[var(--text-secondary)] outline-hidden transition-colors hover:border-accent/30 focus:border-accent/40";
  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (value.minRating > 0) count += 1;
    if (value.maxRating > 0) count += 1;
    if (value.yearFrom.trim() !== "") count += 1;
    if (value.yearTo.trim() !== "") count += 1;
    if (value.statuses.length > 0) count += value.statuses.length;
    return count;
  }, [value]);

  const resetFilters = () => onChange(defaultValue);

  const toggleStatus = (status: string) => {
    onChange({
      ...value,
      statuses: value.statuses.includes(status)
        ? value.statuses.filter((item) => item !== status)
        : [...value.statuses, status],
    });
  };

  useEffect(() => {
    if (!showAdvanced) return;

    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowAdvanced(false);
      }
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [showAdvanced]);

  // A paged parent can load the rest of its list while the dialog is open, so the status
  // options cover every note, not only the pages loaded so far.
  useEffect(() => {
    if (!showAdvanced || !onAdvancedOpenChange) return;
    onAdvancedOpenChange(true);
    return () => onAdvancedOpenChange(false);
  }, [showAdvanced, onAdvancedOpenChange]);

  return (
    <>
      <div className="w-full sm:w-auto">
        <div className="flex w-full items-center gap-2 sm:w-auto">
          {filteredCount < totalCount && (
            <span className="text-[12px] text-[var(--text-muted)] tabular-nums sm:text-[11px]">
              {filteredCount}/{totalCount}
            </span>
          )}
          <select
            value={value.sort}
            onChange={(e) => onChange({ ...value, sort: e.target.value as SortOption })}
            aria-label="Sıralama"
            className={selectClass}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {inlineContent}
          <div className="flex-1 sm:hidden" />
          <button
            type="button"
            onClick={() => setShowAdvanced(true)}
            className={`h-9 cursor-pointer rounded-xl border px-2.5 text-xs font-semibold transition-colors sm:h-10 sm:px-3 ${
              showAdvanced || activeFilterCount > 0
                ? "border-accent/35 bg-accent/8 text-[var(--gold)]"
                : "border-[var(--border)] bg-[var(--surface-strong)] text-[var(--text-secondary)] hover:border-accent/30 hover:text-[var(--text-primary)]"
            }`}
          >
            Filtreler{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
          </button>
        </div>
      </div>

      {showAdvanced && (
        <div
          className="fixed inset-0 z-[90] bg-[rgba(3,6,12,0.76)] p-4 backdrop-blur-md sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sort-filter-title"
          onClick={() => setShowAdvanced(false)}
        >
          <div className="flex min-h-full items-end justify-center sm:items-center">
            <div
              ref={trapRef}
              className="w-full max-w-3xl rounded-[30px] border border-[var(--border)] bg-[var(--bg-card)] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.34)] sm:p-6"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
                <div className="min-w-0">
                  <h3
                    id="sort-filter-title"
                    className="text-lg font-semibold text-[var(--text-primary)]"
                  >
                    Filtreleri Düzenle
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-[var(--text-secondary)]">
                    Puan, yıl ve durum seçeneklerini buradan yönet. Değişiklikler anında listeye
                    uygulanır.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAdvanced(false)}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface-strong)] text-lg text-[var(--text-secondary)] transition-colors hover:border-accent/30 hover:text-[var(--text-primary)]"
                  aria-label="Filtre panelini kapat"
                >
                  <XIcon size={16} weight="bold" aria-hidden />
                </button>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <select
                  value={value.minRating}
                  onChange={(e) => onChange({ ...value, minRating: Number(e.target.value) })}
                  aria-label="En az puan"
                  className={selectClass}
                >
                  {MIN_RATING_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <select
                  value={value.maxRating}
                  onChange={(e) => onChange({ ...value, maxRating: Number(e.target.value) })}
                  aria-label="En çok puan"
                  className={selectClass}
                >
                  {MAX_RATING_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1900}
                  max={2099}
                  value={value.yearFrom}
                  onChange={(e) => onChange({ ...value, yearFrom: e.target.value })}
                  aria-label="Başlangıç yılı"
                  placeholder="Yıl (en az)"
                  className={inputClass}
                />
                <input
                  type="number"
                  inputMode="numeric"
                  min={1900}
                  max={2099}
                  value={value.yearTo}
                  onChange={(e) => onChange({ ...value, yearTo: e.target.value })}
                  aria-label="Bitiş yılı"
                  placeholder="Yıl (en çok)"
                  className={inputClass}
                />
              </div>

              {availableStatuses.length > 0 && (
                <div className="mt-5">
                  <p className="text-[12.5px] font-semibold text-[var(--text-muted)]">Durumlar</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {availableStatuses.map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => toggleStatus(status)}
                        className={`rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors ${
                          value.statuses.includes(status)
                            ? "border-accent/35 bg-accent/10 text-[var(--gold)]"
                            : "border-[var(--border)] text-[var(--text-muted)] hover:border-accent/25 hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-5 flex flex-col gap-3 border-t border-[var(--border)] pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm text-[var(--text-secondary)]">
                    {activeFilterCount > 0
                      ? `${activeFilterCount} aktif filtre uygulanıyor.`
                      : "Henüz aktif filtre yok."}
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                    Yıl aralığı dizi gibi çok yıllı içeriklerde kesişim mantığıyla çalışır.
                  </p>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="rounded-xl border border-[var(--border)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-accent/30 hover:text-[var(--text-primary)]"
                  >
                    Sıfırla
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAdvanced(false)}
                    className="rounded-xl bg-[var(--gold)] px-4 py-2 text-xs font-semibold text-[var(--text-on-accent)] transition-colors hover:bg-[var(--gold-light)]"
                  >
                    Kapat
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
