"use client";

import React, { ViewTransition } from "react";
import Link from "next/link";
import type { Post } from "@/types";
import StarRating from "@/components/StarRating";
import { StatusBadge } from "@/components/StatusBadge";
import TagBadge from "@/components/TagBadge";
import { ResilientImage } from "@/components/ResilientImage";
import { PushPin } from "@phosphor-icons/react";
import { getCategoryLabel } from "@/lib/categories";
import { formatRating } from "@/lib/number-format";
import { formatDisplaySentence, formatDisplayTitle } from "@/lib/display-text";
import { getPostImageSrc } from "@/lib/post-image";
import { estimateReadingTime, formatReadingTime } from "@/lib/reading-time";
import { shouldHideExcerpt } from "./posts-list-utils";
import { noteCoverTransitionName } from "@/lib/view-transitions";
import { formatNoteDate } from "@/lib/note-date";

/* ── Shared date + reading-time display ── */

function PostMeta({ post }: { readonly post: Post }) {
  const rt = formatReadingTime(estimateReadingTime(post.content));
  return (
    <span className="text-[12px] font-medium whitespace-nowrap text-[var(--text-muted)] tabular-nums">
      {rt ? `${rt} · ${formatNoteDate(post.date)}` : formatNoteDate(post.date)}
    </span>
  );
}

/* ── Featured card (hero, grid-only, no search) ── */

export const FeaturedCard = React.memo(function FeaturedCard({
  post,
  activeTab,
}: {
  readonly post: Post;
  readonly activeTab: string;
}) {
  return (
    <Link href={`/posts/${post.id}`} className="group mb-4 block">
      <article className="dn-hero-scope relative h-[300px] overflow-hidden rounded-[28px] border border-[var(--border)] bg-[var(--bg-card)] transition-colors duration-500 hover:border-[var(--text-faint)] sm:h-[380px] lg:h-[460px]">
        {/* The picture sinks and dims as the card scrolls out (CSS view timeline). */}
        <ViewTransition name={noteCoverTransitionName(post.id)} share="dn-cover">
          <div className="dn-hero-sink absolute inset-0 origin-top">
            <ResilientImage
              src={getPostImageSrc(post.image, post.category)}
              alt={post.title}
              fill
              sizes="(max-width: 768px) 100vw, 1024px"
              className="object-cover transition-transform duration-[1400ms] ease-out-expo group-hover:scale-[1.05]"
              priority
            />
          </div>
        </ViewTransition>
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, var(--media-overlay-soft) 0%, var(--media-overlay-mid) 55%, var(--media-overlay-strong) 100%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(120deg, var(--media-panel-sheen) 0%, transparent 40%, transparent 75%, var(--media-panel-sheen) 100%)",
          }}
        />

        <div className="absolute top-5 left-5 flex items-center gap-2">
          <span className="rounded-full bg-[var(--media-accent)] px-3 py-1 text-[11px] font-medium text-ink">
            {activeTab === "kaydedilenler" ? "Kaydedilen" : "Öne Çıkan"}
          </span>
          {post.status && <StatusBadge status={post.status} />}
        </div>

        <div className="dn-hero-lift absolute right-0 bottom-0 left-0 p-4 sm:p-7 lg:p-9">
          <div className="dn-fade-in mb-3 flex items-center gap-2.5 [--dn-rise-delay:80ms]">
            <span className="rounded-full border border-white/25 bg-ink/35 px-2.5 py-1 text-[12px] font-medium text-white/85">
              {getCategoryLabel(post.category)}
              {post.years ? ` · ${post.years}` : ""}
            </span>
          </div>
          <h2 className="dn-display mb-2 max-w-[80%] text-[40px] leading-[0.92] tracking-[-0.02em] text-[var(--media-text-primary)] italic sm:text-6xl sm:leading-none lg:text-7xl lg:leading-none">
            <span className="dn-rise-mask">
              <span className="dn-rise block [--dn-rise-delay:140ms]">
                {formatDisplayTitle(post.title)}
              </span>
            </span>
          </h2>
          {post.creator && (
            <p className="mb-4 text-sm text-[var(--media-text-secondary)]">
              {formatDisplayTitle(post.creator)}
            </p>
          )}
          <div className="flex items-center gap-3">
            <StarRating rating={post.rating} size={14} tone="onMedia" />
            {post.rating > 0 && (
              <span className="text-xs text-[var(--media-text-secondary)]">
                {formatRating(post.rating)}/5
              </span>
            )}
            <span className="ml-auto hidden text-[12.5px] font-medium text-[var(--media-text-secondary)] sm:inline">
              {formatNoteDate(post.date)}
            </span>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#f2efe8] text-[#0b0b0a] transition-transform duration-700 ease-out-expo group-hover:rotate-45 sm:ml-4">
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                aria-hidden
              >
                <path d="M7 17 17 7M9 7h8v8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
});

/* ── Grid card ── */

export const PostGridCard = React.memo(function PostGridCard({
  post,
  index,
  showIndex,
  activeTags,
  onToggleTag,
}: {
  readonly post: Post;
  readonly index: number;
  readonly showIndex: boolean;
  readonly activeTags: readonly string[];
  readonly onToggleTag: (name: string) => void;
}) {
  const displayTitle = formatDisplayTitle(post.title);
  const displayCreator = formatDisplayTitle(post.creator);
  const displayExcerpt = formatDisplaySentence(post.excerpt);

  return (
    <Link
      href={`/posts/${post.id}`}
      className={`group dn-reveal block rounded-[22px] focus-visible:ring-2 focus-visible:ring-[var(--gold)]/50 focus-visible:outline-none ${index % 2 === 1 ? "dn-reveal-late" : ""}`}
    >
      <article className="relative flex h-full flex-row overflow-hidden rounded-[22px] border border-[var(--border)] bg-[var(--bg-card)] shadow-[var(--shadow-soft)] transition-[transform,border-color,box-shadow] duration-500 ease-out-expo hover:-translate-y-1 hover:border-[var(--text-faint)] hover:shadow-[var(--shadow-card)]">
        {/* Hover detail: a hairline of accent light draws along the bottom edge. */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-px origin-left scale-x-0 bg-gradient-to-r from-transparent via-[var(--gold)] to-transparent transition-transform duration-700 ease-out-expo group-hover:scale-x-100"
        />
        {showIndex && (
          <div className="hidden w-9 shrink-0 items-center justify-center border-r border-[var(--border)] sm:flex">
            <span className="dn-mono text-[12px] text-[var(--text-faint)] tabular-nums transition-colors duration-300 group-hover:text-[var(--gold)]">
              {String(index + 2).padStart(2, "0")}
            </span>
          </div>
        )}

        <ViewTransition name={noteCoverTransitionName(post.id)} share="dn-cover">
          <div className="relative min-h-[172px] w-[36%] shrink-0 overflow-hidden sm:min-h-[160px] sm:w-[34%]">
            <ResilientImage
              src={getPostImageSrc(post.image, post.category)}
              alt={displayTitle}
              fill
              variant="wide"
              responsive
              sizes="(max-width: 768px) 36vw, 200px"
              className="object-cover transition-transform duration-[1200ms] ease-out-expo group-hover:scale-[1.06]"
            />
            <div
              aria-hidden
              className="absolute inset-0 bg-ink/0 transition-colors duration-500 group-hover:bg-ink/15"
            />
            <div className="absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[var(--image-edge-fade)] to-transparent" />
          </div>
        </ViewTransition>

        <div className="flex min-w-0 flex-1 flex-col justify-between p-3.5 sm:p-5">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-1.5">
              <span className="shrink-0 text-[11px] font-medium text-[var(--gold)]">
                {getCategoryLabel(post.category)}
              </span>
              {post.isPinned && (
                <span className="flex shrink-0 items-center gap-1 rounded-xs border border-accent/25 bg-accent/8 px-1.5 py-0.5 text-[11px] font-semibold text-accent">
                  <PushPin size={9} weight="fill" /> Sabit
                </span>
              )}
              {post.isDraft && (
                <span className="shrink-0 rounded-xs border border-[#f59e0b]/25 bg-[#f59e0b]/8 px-1.5 py-0.5 text-[11px] font-bold text-[#f59e0b]">
                  Taslak
                </span>
              )}
              {post.isArchived && (
                <span className="shrink-0 rounded-xs border border-[color-mix(in_srgb,var(--text-muted)_25%,transparent)] bg-[color-mix(in_srgb,var(--text-muted)_8%,transparent)] px-1.5 py-0.5 text-[11px] font-bold text-[var(--text-muted)]">
                  Arşiv
                </span>
              )}
              {post.years && (
                <span className="dn-mono text-[12px] text-[var(--text-muted)]">{post.years}</span>
              )}
              {post.status && <StatusBadge status={post.status} tone="surface" />}
            </div>

            <h2 className="mb-1 line-clamp-2 text-[17px] leading-[1.15] font-bold tracking-[-0.025em] text-[var(--text-primary)] sm:text-lg sm:leading-7">
              {displayTitle}
            </h2>

            {post.creator && (
              <p className="mb-1.5 text-xs text-[var(--text-muted)]">{displayCreator}</p>
            )}

            {post.tags && post.tags.length > 0 && (
              <div
                className="mb-1.5 flex flex-wrap gap-1"
                data-no-route-progress
                onClick={(e) => e.preventDefault()}
              >
                {post.tags.slice(0, 3).map((tag) => (
                  <TagBadge
                    key={tag.id}
                    tag={tag}
                    active={activeTags.includes(tag.name)}
                    onClick={onToggleTag}
                  />
                ))}
                {post.tags.length > 3 && (
                  <span className="self-center text-[12px] text-[var(--text-muted)]">
                    +{post.tags.length - 3}
                  </span>
                )}
              </div>
            )}

            {!shouldHideExcerpt(post) && (
              <p className="hidden text-xs leading-relaxed text-[var(--text-muted)] sm:line-clamp-2">
                {displayExcerpt}
              </p>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-t border-dashed border-[var(--border)] pt-3">
            <StarRating rating={post.rating} size={11} />
            <PostMeta post={post} />
          </div>
        </div>
      </article>
    </Link>
  );
});

/* ── List card ── */

export const PostListCard = React.memo(function PostListCard({
  post,
  activeTags,
  onToggleTag,
}: {
  readonly post: Post;
  readonly activeTags: readonly string[];
  readonly onToggleTag: (name: string) => void;
}) {
  const displayTitle = formatDisplayTitle(post.title);
  const displayCreator = formatDisplayTitle(post.creator);
  const displayExcerpt = formatDisplaySentence(post.excerpt);

  return (
    <Link
      href={`/posts/${post.id}`}
      className="group dn-reveal block rounded-[20px] [--dn-reveal-y:16px] focus-visible:ring-2 focus-visible:ring-[var(--gold)]/50 focus-visible:outline-none"
    >
      <article className="flex items-center gap-4 overflow-hidden rounded-[20px] border border-[var(--border)] bg-[var(--bg-card)] px-3 py-3 transition-[border-color,background-color] duration-500 ease-out-expo hover:border-[var(--text-faint)] hover:bg-[var(--bg-raised)] sm:px-4">
        <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg border border-[var(--border)]">
          <ResilientImage
            src={getPostImageSrc(post.image, post.category)}
            alt={displayTitle}
            fill
            variant="tall"
            responsive
            sizes="64px"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-[var(--gold)]">
              {getCategoryLabel(post.category)}
            </span>
            {post.years && (
              <span className="dn-mono text-[12px] text-[var(--text-muted)]">{post.years}</span>
            )}
            {post.status && <StatusBadge status={post.status} tone="surface" />}
          </div>

          <h2 className="line-clamp-1 text-[15px] font-bold tracking-[-0.02em] text-[var(--text-primary)] sm:text-base">
            {displayTitle}
          </h2>

          <p className="mt-1 line-clamp-1 text-xs text-[var(--text-muted)]">
            {[displayCreator, shouldHideExcerpt(post) ? null : displayExcerpt]
              .filter(Boolean)
              .join(" • ")}
          </p>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <StarRating rating={post.rating} size={10} />
            <PostMeta post={post} />
          </div>
        </div>
      </article>
    </Link>
  );
});
