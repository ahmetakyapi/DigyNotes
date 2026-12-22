"use client";

/*
  LAYOUT: Centered empty state inside a dashed hairline frame.
  TOP: illustration — an empty film strip (sprocket holes, three frames fading out at the
       sides); the centre frame carries the page icon, an accent dot marks it.
  MIDDLE: Title Case headline with optional serif accent, one-line description.
  BOTTOM: up to two actions (primary pill + ghost link).
*/
import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowCounterClockwiseIcon,
  ArrowRightIcon,
  CompassIcon,
  NotebookIcon,
  PlusIcon,
  SignInIcon,
} from "@phosphor-icons/react";
import { motion, useReducedMotion } from "motion/react";

const EASE = [0.16, 1, 0.3, 1] as const;

/* The icon follows from where the button leads, so no caller has to pick one. */
function ActionIcon({ href }: { href?: string }) {
  const props = { size: 16, weight: "bold", "aria-hidden": true } as const;
  if (!href) return <ArrowCounterClockwiseIcon {...props} />;
  if (href.startsWith("/new-post")) return <PlusIcon {...props} />;
  if (href.startsWith("/discover")) return <CompassIcon {...props} />;
  if (href.startsWith("/notes")) return <NotebookIcon {...props} />;
  if (href.startsWith("/login")) return <SignInIcon {...props} />;
  return <ArrowRightIcon {...props} />;
}

type Action = { label: string; href?: string; onClick?: () => void; icon?: ReactNode };

function ActionButton({ action, primary }: { action: Action; primary: boolean }) {
  const cls = primary
    ? "inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-[var(--gold)] px-5 text-sm font-semibold text-[var(--text-on-accent)] transition duration-300 hover:-translate-y-0.5 hover:bg-[var(--gold-light)] active:scale-95"
    : "inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-[var(--border)] px-5 text-sm font-medium text-[var(--text-secondary)] transition-colors duration-200 hover:border-[var(--text-muted)] hover:text-[var(--text-primary)] active:scale-95";
  if (action.href)
    return (
      <Link href={action.href} className={cls}>
        {action.icon ?? <ActionIcon href={action.href} />}
        {action.label}
      </Link>
    );
  return (
    <button type="button" onClick={action.onClick} className={cls}>
      {action.icon ?? <ActionIcon href={action.href} />}
      {action.label}
    </button>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  primary,
  secondary,
  compact = false,
  headingLevel: Heading = "h2",
  children,
}: {
  icon?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  primary?: Action;
  secondary?: Action;
  compact?: boolean;
  /** "h1" when the state is the whole page. */
  headingLevel?: "h1" | "h2" | "h3";
  children?: ReactNode;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={`relative overflow-hidden rounded-[28px] border border-dashed border-[var(--border)] bg-[var(--bg-card)] px-6 text-center ${
        compact ? "py-10" : "py-14 sm:py-16"
      }`}
      initial={reduce ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease: EASE }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(ellipse_at_top,rgb(var(--gold-rgb)/0.09),transparent_70%)]"
      />

      {/* Empty film strip: three frames on a strip with sprocket holes; the outer two
          fade into the card, the centre one waits with the page icon. It slides in
          once (CSS), no endless loop. */}
      <div aria-hidden className="relative mx-auto mb-9 w-[244px] sm:w-[280px]">
        <div className="dn-strip-in relative rounded-[10px] border border-[var(--border)] bg-[var(--bg-raised)] [mask-image:linear-gradient(90deg,transparent,black_22%,black_78%,transparent)] px-2 py-[18px]">
          {(["top-[6px]", "bottom-[6px]"] as const).map((edge) => (
            <div key={edge} className={`absolute inset-x-2 ${edge} flex justify-between`}>
              {Array.from({ length: 11 }, (_, i) => (
                <span key={i} className="h-[6px] w-[9px] rounded-[2px] bg-[var(--bg-base)]" />
              ))}
            </div>
          ))}
          <div className="grid grid-cols-3 gap-2">
            <span className="h-[72px] rounded-[6px] border border-[var(--border)] bg-[var(--bg-card)]" />
            <span className="relative flex h-[72px] flex-col items-center justify-center gap-1.5 rounded-[6px] border border-[var(--text-faint)] bg-[var(--bg-card)] text-[var(--gold)]">
              {icon}
              <span className="h-1 w-7 rounded-full bg-[var(--border)]" />
            </span>
            <span className="h-[72px] rounded-[6px] border border-[var(--border)] bg-[var(--bg-card)]" />
          </div>
        </div>
        <span className="absolute -top-1.5 left-1/2 ml-[30px] h-3 w-3 rounded-full bg-[var(--gold)] ring-4 ring-[var(--bg-card)] sm:ml-[36px]" />
      </div>

      <Heading className="relative mx-auto max-w-[460px] text-2xl leading-tight font-extrabold tracking-[-0.035em] text-[var(--text-primary)] sm:text-[28px]">
        {title}
      </Heading>
      {description && (
        <p className="relative mx-auto mt-3 max-w-[420px] text-sm leading-relaxed text-[var(--text-secondary)]">
          {description}
        </p>
      )}
      {children}
      {(primary || secondary) && (
        <div className="relative mt-7 flex flex-wrap items-center justify-center gap-3">
          {primary && <ActionButton action={primary} primary />}
          {secondary && <ActionButton action={secondary} primary={false} />}
        </div>
      )}
    </motion.div>
  );
}
