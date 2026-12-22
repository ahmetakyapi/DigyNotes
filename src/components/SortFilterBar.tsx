"use client";
import { PillSelect } from "@/components/ui/PillSelect";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowCounterClockwiseIcon,
  CalendarBlankIcon,
  CheckIcon,
  ListChecksIcon,
  SlidersHorizontalIcon,
  StarIcon,
} from "@phosphor-icons/react";
import { Dialog, dialogButton } from "@/components/ui/Dialog";
import { Em } from "@/components/ui/PageHeader";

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
  { value: "newest", label: "En Yeni" },
  { value: "oldest", label: "En Eski" },
  { value: "rating_desc", label: "Puan ↓" },
  { value: "rating_asc", label: "Puan ↑" },
  { value: "az", label: "A → Z" },
  { value: "za", label: "Z → A" },
];

const MIN_RATING_OPTIONS = [
  { value: 0, label: "Hepsi" },
  { value: 2, label: "2+" },
  { value: 3, label: "3+" },
  { value: 4, label: "4+" },
  { value: 4.5, label: "4,5+" },
];

const MAX_RATING_OPTIONS = [
  { value: 0, label: "Hepsi" },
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
  const closeAdvanced = useCallback(() => setShowAdvanced(false), []);
  const selectClass =
    "h-[42px] rounded-full border border-[var(--border)] bg-[var(--surface-strong)] px-2.5 text-xs font-medium text-[var(--text-secondary)] outline-hidden transition-colors hover:border-accent/30 focus:border-accent/40 cursor-pointer sm:h-10 sm:min-w-[112px] sm:px-2.5";
  const inputClass =
    "h-11 w-full min-w-0 rounded-xl border border-[var(--border)] bg-[var(--bg-raised)] px-3.5 text-[16px] sm:text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-hidden transition-colors hover:border-accent/30 focus:border-accent/40";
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
          <PillSelect
            value={value.sort}
            onChange={(e) => onChange({ ...value, sort: e.target.value as SortOption })}
            aria-label="Sıralama"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </PillSelect>
          {inlineContent}
          <div className="flex-1 sm:hidden" />
          <button
            type="button"
            onClick={() => setShowAdvanced(true)}
            className={`inline-flex h-[42px] cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors sm:h-10 sm:px-3 ${
              showAdvanced || activeFilterCount > 0
                ? "border-accent/35 bg-accent/8 text-[var(--gold)]"
                : "border-[var(--border)] bg-[var(--surface-strong)] text-[var(--text-secondary)] hover:border-accent/30 hover:text-[var(--text-primary)]"
            }`}
          >
            <SlidersHorizontalIcon size={15} weight="bold" aria-hidden />
            Filtreler{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
          </button>
        </div>
      </div>

      <Dialog
        open={showAdvanced}
        onClose={closeAdvanced}
        closeLabel="Filtre panelini kapat"
        size="md"
        icon={<SlidersHorizontalIcon size={30} weight="duotone" />}
        title={
          <>
            Notlarını <Em>Süz</Em>
          </>
        }
        description="Seçtikçe liste arkada güncellenir."
        footer={
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={resetFilters}
              disabled={activeFilterCount === 0}
              className={dialogButton.quiet}
            >
              <ArrowCounterClockwiseIcon size={16} weight="bold" aria-hidden />
              Sıfırla
            </button>
            <button type="button" onClick={closeAdvanced} className={dialogButton.accent}>
              <CheckIcon size={16} weight="bold" aria-hidden />
              {activeFilterCount > 0 ? "Sonuçları Gör" : "Tamam"}
            </button>
          </div>
        }
      >
        <div className="space-y-6">
          <RatingChoice
            label="En Az Puan"
            name="filter-min-rating"
            options={MIN_RATING_OPTIONS}
            value={value.minRating}
            onChange={(minRating) => onChange({ ...value, minRating })}
          />
          <RatingChoice
            label="En Çok Puan"
            name="filter-max-rating"
            options={MAX_RATING_OPTIONS}
            value={value.maxRating}
            onChange={(maxRating) => onChange({ ...value, maxRating })}
          />

          <fieldset>
            <legend className={groupLabel}>
              <CalendarBlankIcon size={16} weight="duotone" aria-hidden /> Yapım Yılı
            </legend>
            <div className="flex items-center gap-3">
              <input
                type="number"
                inputMode="numeric"
                min={1900}
                max={2099}
                value={value.yearFrom}
                onChange={(e) => onChange({ ...value, yearFrom: e.target.value })}
                aria-label="Başlangıç yılı"
                placeholder="1990"
                className={inputClass}
              />
              <span aria-hidden className="h-px w-4 shrink-0 bg-[var(--text-faint)]" />
              <input
                type="number"
                inputMode="numeric"
                min={1900}
                max={2099}
                value={value.yearTo}
                onChange={(e) => onChange({ ...value, yearTo: e.target.value })}
                aria-label="Bitiş yılı"
                placeholder="2026"
                className={inputClass}
              />
            </div>
          </fieldset>

          {availableStatuses.length > 0 && (
            <fieldset>
              <legend className={groupLabel}>
                <ListChecksIcon size={16} weight="duotone" aria-hidden /> Durum
              </legend>
              <div className="flex flex-wrap gap-2">
                {availableStatuses.map((status) => {
                  const active = value.statuses.includes(status);
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => toggleStatus(status)}
                      aria-pressed={active}
                      className={`${choicePill} cursor-pointer ${
                        active
                          ? "border-accent bg-accent text-[var(--text-on-accent)]"
                          : "border-[var(--border)] bg-[var(--bg-raised)] text-[var(--text-secondary)] hover:border-[var(--text-muted)]"
                      }`}
                    >
                      {active && <CheckIcon size={13} weight="bold" aria-hidden />}
                      {status}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}
        </div>
      </Dialog>
    </>
  );
}

const groupLabel =
  "mb-2.5 flex items-center gap-2 text-[13.5px] font-semibold text-[var(--text-primary)] [&>svg]:text-[var(--gold)]";
const choicePill =
  "inline-flex h-10 items-center gap-1 rounded-full border px-3 text-[13.5px] sm:gap-1.5 sm:px-4 font-medium transition-colors duration-200";

/** Rating limits laid open as star pills; real radios underneath for the keyboard. */
function RatingChoice({
  label,
  name,
  options,
  value,
  onChange,
}: {
  readonly label: string;
  readonly name: string;
  readonly options: readonly { value: number; label: string }[];
  readonly value: number;
  readonly onChange: (value: number) => void;
}) {
  return (
    <fieldset>
      <legend className={groupLabel}>
        <StarIcon size={16} weight="duotone" aria-hidden /> {label}
      </legend>
      <div className="flex flex-wrap gap-1.5 sm:gap-2">
        {options.map((option) => (
          <label key={option.value} className="relative cursor-pointer">
            <input
              type="radio"
              name={name}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
            <span
              className={`${choicePill} border-[var(--border)] bg-[var(--bg-raised)] text-[var(--text-secondary)] peer-checked:border-accent peer-checked:bg-accent peer-checked:text-[var(--text-on-accent)] peer-hover:border-[var(--text-muted)] peer-focus-visible:ring-2 peer-focus-visible:ring-accent/40`}
            >
              {option.value > 0 && <StarIcon size={13} weight="fill" aria-hidden />}
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
