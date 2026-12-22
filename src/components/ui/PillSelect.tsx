import type { ComponentProps } from "react";
import { CaretDownIcon } from "@phosphor-icons/react";

/** The one sort/filter select: a pill with our own caret instead of the browser's arrow. */
export function PillSelect({ className = "", children, ...props }: ComponentProps<"select">) {
  return (
    <span className={`relative inline-flex min-w-0 ${className}`}>
      <select
        {...props}
        className="h-[42px] w-full min-w-0 cursor-pointer appearance-none rounded-full border border-[var(--border)] bg-[var(--bg-card)] pr-7 pl-3.5 text-[16px] font-medium text-ellipsis text-[var(--text-secondary)] outline-hidden transition-colors duration-200 hover:border-[var(--text-faint)] focus:border-accent focus:ring-3 focus:ring-accent/15 sm:h-10 sm:pr-9 sm:pl-4 sm:text-[13px]"
      >
        {children}
      </select>
      <CaretDownIcon
        size={12}
        weight="bold"
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[var(--text-muted)]"
      />
    </span>
  );
}
