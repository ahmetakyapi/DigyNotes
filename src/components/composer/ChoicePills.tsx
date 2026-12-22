"use client";

import type { ReactNode } from "react";

interface ChoicePillsProps {
  /** Also the radio group's name, so it must be unique on the page. */
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly options: readonly { value: string; label: string; icon?: ReactNode }[];
  readonly onChange: (value: string) => void;
}

/**
 * A handful of choices laid open as pills instead of hidden in a select. Real radio inputs
 * underneath: arrow keys, screen readers and form focus work as the browser does them.
 */
export function ChoicePills({ id, label, value, options, onChange }: ChoicePillsProps) {
  return (
    <fieldset id={id} className="min-w-0">
      <legend className="mb-2 block text-[13px] font-medium text-[var(--text-secondary)]">
        {label}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option.value} className="relative cursor-pointer">
            <input
              type="radio"
              name={id}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
            <span className="flex h-10 items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg-raised)] px-4 text-[13.5px] font-medium text-[var(--text-secondary)] transition-colors duration-200 ease-out-expo peer-checked:border-accent peer-checked:bg-accent peer-checked:text-[var(--text-on-accent)] peer-hover:border-[var(--text-muted)] peer-focus-visible:ring-2 peer-focus-visible:ring-accent/40 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-[var(--bg-card)]">
              {option.icon}
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
