"use client";

/*
  LAYOUT: one shell for every dialog — a bottom sheet on phones, a centred card from sm.
  TOP: a tinted band with film-strip sprocket holes; it carries the visual (the note's
       cover, faces, or a duotone icon in a medallion) and fades into the card.
  MIDDLE: headline (serif accent via <Em>) + one supporting line, then the body.
  BOTTOM: optional action row that stays in view while the body scrolls.
*/
import { useEffect, useId, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { XIcon } from "@phosphor-icons/react";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { useIsHydrating } from "@/hooks/useIsHydrating";
import { modalBackdrop, modalPanel } from "@/lib/variants";
import { ResilientImage } from "@/components/ResilientImage";

export type DialogTone = "accent" | "warm" | "danger";

const BAND: Record<DialogTone, string> = {
  accent:
    "bg-[radial-gradient(120%_130%_at_50%_0%,rgb(var(--gold-rgb)/0.34),rgb(var(--gold-rgb)/0.08)_55%,transparent_80%)]",
  warm: "bg-[radial-gradient(120%_130%_at_50%_0%,rgb(var(--accent-2-rgb)/0.34),rgb(var(--accent-2-rgb)/0.08)_55%,transparent_80%)]",
  danger:
    "bg-[radial-gradient(120%_130%_at_50%_0%,rgb(var(--danger-rgb)/0.3),rgb(var(--danger-rgb)/0.07)_55%,transparent_80%)]",
};

const MEDALLION: Record<DialogTone, string> = {
  accent: "bg-accent text-[var(--text-on-accent)]",
  warm: "bg-accent-2 text-[var(--bg-base)]",
  danger: "bg-[var(--danger)] text-[var(--bg-base)]",
};

const WIDTH = { sm: "sm:max-w-[420px]", md: "sm:max-w-[520px]", lg: "sm:max-w-[640px]" } as const;

interface DialogProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly title: ReactNode;
  readonly description?: ReactNode;
  readonly icon: ReactNode;
  readonly tone?: DialogTone;
  readonly size?: keyof typeof WIDTH;
  /** Replaces the lone medallion; the icon then becomes a small badge on the visual. */
  readonly visual?: ReactNode;
  readonly children?: ReactNode;
  readonly footer?: ReactNode;
  /** Label of the X button; leave out when the footer already has a way out. */
  readonly closeLabel?: string;
  /** While an action runs: Escape, backdrop and X do nothing. */
  readonly busy?: boolean;
}

export function Dialog({
  open,
  onClose,
  title,
  description,
  icon,
  tone = "accent",
  size = "sm",
  visual,
  children,
  footer,
  closeLabel,
  busy = false,
}: DialogProps) {
  const id = useId();
  const hydrating = useIsHydrating();
  const trapRef = useFocusTrap(open && !hydrating);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || busy) return;
      event.preventDefault();
      onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, busy, onClose]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  if (hydrating) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${id}-title`}
          aria-describedby={description ? `${id}-description` : undefined}
        >
          <motion.div
            className="absolute inset-0 bg-ink/75 backdrop-blur-xs"
            initial="hidden"
            animate="visible"
            exit="exit"
            variants={modalBackdrop}
            aria-hidden
            onMouseDown={busy ? undefined : onClose}
          />

          <motion.div
            ref={trapRef}
            className={`relative flex max-h-[92svh] w-full flex-col overflow-hidden rounded-t-[28px] border border-[var(--border)] bg-[var(--bg-card)] shadow-[var(--shadow-deep)] sm:rounded-[28px] ${WIDTH[size]}`}
            initial="hidden"
            animate="visible"
            exit="exit"
            variants={modalPanel}
          >
            <div
              aria-hidden
              className={`pointer-events-none absolute inset-x-0 top-0 h-52 ${BAND[tone]}`}
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-4 top-2.5 flex justify-between [mask-image:linear-gradient(90deg,transparent,black_18%,black_82%,transparent)]"
            >
              {Array.from({ length: 17 }, (_, i) => (
                <span
                  key={i}
                  className="h-[7px] w-[11px] rounded-[2.5px] bg-[var(--bg-base)] opacity-60"
                />
              ))}
            </div>

            <div className="relative min-h-0 flex-1 overflow-y-auto px-5 pt-10 pb-5 sm:px-7 sm:pb-6">
              <div className="flex flex-col items-center text-center">
                {visual ? (
                  <div className="relative">
                    {visual}
                    <span
                      aria-hidden
                      className={`absolute -right-3 -bottom-3 flex h-10 w-10 items-center justify-center rounded-full ring-4 ring-[var(--bg-card)] ${MEDALLION[tone]}`}
                    >
                      {icon}
                    </span>
                  </div>
                ) : (
                  <span
                    aria-hidden
                    className={`flex h-16 w-16 -rotate-6 items-center justify-center rounded-[20px] shadow-[var(--shadow-soft)] ${MEDALLION[tone]}`}
                  >
                    {icon}
                  </span>
                )}
                <h2
                  id={`${id}-title`}
                  className={`mt-6 text-[26px] leading-[1.1] font-extrabold tracking-[-0.035em] text-balance text-[var(--text-primary)] ${
                    tone === "danger" ? "[&_.dn-em]:text-[var(--danger)]" : ""
                  }`}
                >
                  {title}
                </h2>
                {description && (
                  <div
                    id={`${id}-description`}
                    className="mt-2 max-w-[42ch] text-[14.5px] leading-relaxed text-pretty text-[var(--text-secondary)]"
                  >
                    {description}
                  </div>
                )}
              </div>
              {children && <div className="mt-6">{children}</div>}
            </div>

            {footer && (
              <div className="relative border-t border-[var(--border)] bg-[var(--bg-card)] px-5 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:px-7 sm:pb-5">
                {footer}
              </div>
            )}

            {/* Last in the DOM, so the first focus lands on the content, not on the X. */}
            {closeLabel && (
              <button
                type="button"
                onClick={onClose}
                disabled={busy}
                aria-label={closeLabel}
                className="absolute top-7 right-4 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-secondary)] transition-colors duration-200 hover:border-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-50"
              >
                <XIcon size={15} weight="bold" aria-hidden />
              </button>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}

const pill =
  "inline-flex min-h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold transition duration-200 ease-out-expo active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50";

export const dialogButton = {
  quiet: `${pill} border border-[var(--border)] bg-[var(--bg-raised)] text-[var(--text-primary)] hover:border-[var(--text-muted)]`,
  accent: `${pill} bg-accent text-[var(--text-on-accent)] hover:bg-[var(--gold-light)]`,
  danger: `${pill} bg-[var(--danger)] text-[var(--bg-base)] hover:bg-[var(--danger-light)]`,
} as const;

const FAN = ["-rotate-3", "z-10 rotate-2 scale-105", "rotate-6"] as const;

/** Up to three covers held like cards: what the dialog is about, seen before it is read. */
export function DialogCovers({ sources }: { readonly sources: readonly string[] }) {
  const covers = sources.slice(0, 3);
  return (
    <div aria-hidden className="flex justify-center pt-1">
      {covers.map((src, index) => (
        <span
          key={`${src}-${index}`}
          className={`relative block h-[124px] w-[86px] overflow-hidden rounded-[14px] border border-[var(--border)] bg-[var(--bg-raised)] shadow-[var(--shadow-soft)] ${
            covers.length === 1 ? "-rotate-3" : FAN[index]
          } ${index > 0 ? "-ml-7" : ""}`}
        >
          <ResilientImage
            src={src}
            alt=""
            fill
            variant="tall"
            sizes="86px"
            className="object-cover"
          />
        </span>
      ))}
    </div>
  );
}
