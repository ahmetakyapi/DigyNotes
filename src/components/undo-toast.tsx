"use client";

import toast from "react-hot-toast";
import { CheckCircleIcon, ClockCounterClockwiseIcon, XIcon } from "@phosphor-icons/react";

/** A toast with a "Geri Al" button, e.g. after a template replaced or left the editor. */
export function showUndoToast(message: string, onUndo: () => void, id = "composer-undo") {
  toast.custom(
    (t) => (
      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-auto flex w-[min(360px,calc(100vw-2rem))] items-center gap-3 rounded-[20px] border border-[var(--border)] bg-[var(--bg-card)] py-3 pr-2 pl-3 shadow-[var(--shadow-card)] transition duration-200 ${
          t.visible ? "translate-y-0 opacity-100" : "-translate-y-1 opacity-0"
        }`}
      >
        <span
          aria-hidden
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-accent/15 text-[var(--gold)]"
        >
          <CheckCircleIcon size={21} weight="duotone" />
        </span>
        <p className="min-w-0 flex-1 text-[13.5px] leading-snug text-[var(--text-primary)]">
          {message}
        </p>
        <button
          type="button"
          onClick={() => {
            onUndo();
            toast.dismiss(t.id);
          }}
          className="inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-accent/10 px-3.5 py-1.5 text-[12.5px] font-semibold text-[var(--gold)] transition-colors hover:bg-accent/20 focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:outline-hidden"
        >
          <ClockCounterClockwiseIcon size={13} weight="bold" aria-hidden />
          Geri Al
        </button>
        <button
          type="button"
          onClick={() => toast.dismiss(t.id)}
          aria-label="Bildirimi kapat"
          className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)] focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:outline-hidden"
        >
          <XIcon size={12} weight="bold" aria-hidden />
        </button>
      </div>
    ),
    { id, duration: 7000 }
  );
}
