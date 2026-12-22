"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";
import { ListBulletsIcon, PencilSimpleLineIcon, XIcon } from "@phosphor-icons/react";
import { Em } from "@/components/ui/PageHeader";
import { countWords, estimateReadingTime, formatReadingTime } from "@/lib/reading-time";
import type { NoteEditorProps } from "./NoteEditor";
import { composerCard, composerHeading, composerHint } from "./composer-styles";

const NoteEditor = dynamic(() => import("./NoteEditor"), {
  ssr: false,
  loading: () => <div className="h-[340px] animate-pulse bg-[var(--bg-raised)]" />,
});

interface WritingCardProps {
  readonly idPrefix: string;
  readonly content: string;
  readonly hint: string;
  readonly invalid: boolean;
  /** Left out where templates make no sense (editing a written note). */
  readonly template?: {
    readonly applied: boolean;
    /** The editor shows nothing but the untouched template: its headings are not "words". */
    readonly untouched: boolean;
    readonly onApply: () => void;
    readonly onRemove: () => void;
  };
  readonly supportsSpoiler: boolean;
  readonly hasSpoiler: boolean;
  readonly onContentChange: NoteEditorProps["onChange"];
  readonly onSpoilerChange: (value: boolean) => void;
}

/* LAYOUT: the writing itself — heading + template pill, the editor, then one quiet line:
   spoiler switch left, word count and reading time right. */
export function WritingCard({
  idPrefix,
  content,
  hint,
  invalid,
  template,
  supportsSpoiler,
  hasSpoiler,
  onContentChange,
  onSpoilerChange,
}: WritingCardProps) {
  const words = useMemo(() => countWords(content), [content]);
  const showStats = words > 0 && !template?.untouched;

  return (
    <div
      className={`${composerCard} relative overflow-hidden border-accent/35 bg-[linear-gradient(180deg,rgb(var(--gold-rgb)/0.1),transparent_190px)]`}
    >
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3.5">
          <span
            aria-hidden
            className="flex h-12 w-12 shrink-0 -rotate-6 items-center justify-center rounded-2xl bg-accent text-[var(--text-on-accent)]"
          >
            <PencilSimpleLineIcon size={24} weight="duotone" />
          </span>
          <div className="min-w-0">
            <h2
              className={`${composerHeading} text-[26px] leading-[1.1] font-extrabold sm:text-[30px] sm:leading-[1.1]`}
            >
              Kendi Sözlerinle <Em>Yaz</Em>
            </h2>
            <p className="mt-1.5 max-w-xl text-[13px] leading-5 text-[var(--text-muted)]">{hint}</p>
          </div>
        </div>
        {template && (
          <button
            type="button"
            onClick={template.applied ? template.onRemove : template.onApply}
            className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 self-start rounded-full border border-[var(--border)] px-3.5 text-[12.5px] font-medium text-[var(--text-secondary)] transition-colors duration-200 ease-out-expo hover:border-[var(--text-muted)] hover:text-[var(--text-primary)] focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:outline-hidden active:scale-95"
          >
            {template.applied ? (
              <XIcon size={12} weight="bold" aria-hidden />
            ) : (
              <ListBulletsIcon size={14} weight="bold" aria-hidden />
            )}
            {template.applied ? "Şablonu Kaldır" : "Şablonu Kullan"}
          </button>
        )}
      </div>

      <div
        className={`dn-compose-editor overflow-hidden rounded-[18px] border ${
          invalid ? "border-danger/70" : "border-[var(--border)]"
        }`}
      >
        <NoteEditor id={`${idPrefix}-content`} value={content} onChange={onContentChange} />
      </div>
      {invalid && (
        <p role="alert" className={`${composerHint} text-[var(--danger)]`}>
          Not içeriği gerekli; tek bir cümle bile yeter.
        </p>
      )}

      <div className="mt-3 flex min-h-10 flex-wrap items-center justify-between gap-x-4 gap-y-1">
        {supportsSpoiler ? (
          <label className="flex min-h-10 cursor-pointer items-center gap-2.5 text-[13.5px] text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={hasSpoiler}
              onChange={(event) => onSpoilerChange(event.target.checked)}
              className="h-[18px] w-[18px] cursor-pointer rounded-sm accent-accent"
            />
            Spoiler var, okumadan önce uyar
          </label>
        ) : (
          <span />
        )}
        {showStats && (
          <p className="text-[12.5px] text-[var(--text-muted)] tabular-nums">
            {words.toLocaleString("tr-TR")} kelime ·{" "}
            {formatReadingTime(estimateReadingTime(content))}
          </p>
        )}
      </div>
    </div>
  );
}
