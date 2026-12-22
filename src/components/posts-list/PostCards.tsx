"use client";

import React, { ViewTransition } from "react";
import Link from "next/link";
import type { Post } from "@/types";
import StarRating from "@/components/StarRating";
import { StatusBadge } from "@/components/StatusBadge";
import { ResilientImage } from "@/components/ResilientImage";
import { NotePoster, useFramedCover } from "@/components/NoteCover";
import { NoteFlags, NoteRowMeta } from "@/components/NoteRowCard";
import { PushPinIcon, StarIcon } from "@phosphor-icons/react";
import { getCategoryLabel } from "@/lib/categories";
import { formatRating } from "@/lib/number-format";
import { formatDisplayName, formatDisplayTitle } from "@/lib/display-text";
import { getPostImageSrc } from "@/lib/post-image";
import { noteCoverTransitionName } from "@/lib/view-transitions";
import { formatNoteDate } from "@/lib/note-date";

/* ── Featured card (hero, grid-only, no search) ── */

export const FeaturedCard = React.memo(function FeaturedCard({
  post,
  activeTab,
}: {
  readonly post: Post;
  readonly activeTab: string;
}) {
  const { framed, onLoad } = useFramedCover(post.image, post.category);
  return (
    <Link href={`/posts/${post.id}`} className="group mb-4 block">
      <article className="dn-hero-scope relative h-[300px] overflow-hidden rounded-[28px] border border-[var(--border)] bg-ink transition-colors duration-500 hover:border-[var(--text-faint)] sm:h-[380px] lg:h-[440px]">
        {/* The picture sinks and dims as the card scrolls out (CSS view timeline). */}
        <ViewTransition name={noteCoverTransitionName(post.id)} share="dn-cover">
          <div className="dn-hero-sink absolute inset-0 origin-top">
            <ResilientImage
              src={getPostImageSrc(post.image, post.category)}
              alt={framed ? "" : post.title}
              fill
              sizes="(max-width: 768px) 100vw, 1104px"
              className={
                framed
                  ? "scale-125 object-cover opacity-75 blur-3xl saturate-150"
                  : "object-cover transition-transform duration-[1400ms] ease-out-expo group-hover:scale-[1.05]"
              }
              onLoad={onLoad}
              priority
            />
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
            {/* Above the scrims, or the print turns grey. An upright poster stands whole on its own light, as on the note page. */}
            {framed && (
              <div className="absolute top-5 right-5 aspect-[2/3] h-[46%] overflow-hidden rounded-[14px] border border-white/15 shadow-[var(--media-glow)] transition-transform duration-[900ms] ease-out-expo group-hover:scale-[1.025] sm:top-1/2 sm:right-[7%] sm:h-[78%] sm:-translate-y-1/2 sm:rounded-[18px]">
                <ResilientImage
                  src={getPostImageSrc(post.image, post.category)}
                  alt={post.title}
                  fill
                  variant="tall"
                  sizes="(max-width: 640px) 120px, 260px"
                  className="object-cover"
                  priority
                />
              </div>
            )}
          </div>
        </ViewTransition>
        <div className="absolute top-5 left-5 flex items-center gap-2">
          <span className="rounded-full bg-[var(--media-accent)] px-3 py-1 text-[11px] font-medium text-ink">
            {activeTab === "kaydedilenler" ? "Kaydedilen" : "Öne Çıkan"}
          </span>
          {post.status && <StatusBadge status={post.status} />}
        </div>

        <div className="dn-hero-lift absolute right-0 bottom-0 left-0 p-4 sm:p-7 lg:p-9">
          <div className="dn-fade-in mb-4 flex items-center gap-2.5 [--dn-rise-delay:80ms]">
            <span className="rounded-full border border-white/25 bg-ink/35 px-2.5 py-1 text-[12px] font-medium text-white/85">
              {getCategoryLabel(post.category)}
              {post.years ? ` · ${post.years}` : ""}
            </span>
          </div>
          <h2
            className={`dn-display mb-2 ${framed ? "sm:max-w-[60%]" : "max-w-[80%]"} text-[40px] leading-[0.92] tracking-[-0.02em] text-[var(--media-text-primary)] italic sm:text-6xl sm:leading-none lg:text-7xl lg:leading-none`}
          >
            <span className="dn-rise-mask">
              <span className="dn-rise block [--dn-rise-delay:140ms]">
                {formatDisplayTitle(post.title)}
              </span>
            </span>
          </h2>
          {post.creator && (
            <p className="mb-4 text-sm text-[var(--media-text-secondary)]">
              {formatDisplayName(post.creator)}
            </p>
          )}
          <div className={`flex items-center gap-3 ${framed ? "sm:max-w-[60%]" : ""}`}>
            <StarRating rating={post.rating} size={14} tone="onMedia" />
            {post.rating > 0 && (
              <span className="text-xs text-[var(--media-text-secondary)]">
                {formatRating(post.rating)}/5
              </span>
            )}
            <span
              className={`hidden text-[12.5px] font-medium text-[var(--media-text-secondary)] sm:inline ${framed ? "" : "ml-auto"}`}
            >
              {formatNoteDate(post.date)}
            </span>
            <span
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#f2efe8] text-[#0b0b0a] transition-transform duration-700 ease-out-expo group-hover:rotate-45 ${framed ? "ml-auto" : "ml-auto sm:ml-4"}`}
            >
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

/* ── Shelf ("Raf"): the covers themselves, one line of caption ── */

export const PostShelfCard = React.memo(function PostShelfCard({
  post,
  priority = false,
}: {
  readonly post: Post;
  readonly priority?: boolean;
}) {
  const title = formatDisplayTitle(post.title);
  const year = /\d{4}/.exec(post.years ?? "")?.[0] ?? null;
  return (
    <Link
      href={`/posts/${post.id}`}
      className="group dn-reveal block rounded-[14px] outline-hidden [--dn-reveal-y:18px] focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:ring-offset-4 focus-visible:ring-offset-[var(--bg-base)]"
    >
      <ViewTransition name={noteCoverTransitionName(post.id)} share="dn-cover">
        <NotePoster
          image={post.image}
          category={post.category}
          title={title}
          sizes="(max-width: 640px) 32vw, (max-width: 1024px) 22vw, 170px"
          priority={priority}
          className="w-full rounded-[14px] shadow-[var(--shadow-soft)] transition-[transform,box-shadow] duration-500 ease-out-expo group-hover:-translate-y-1.5 group-hover:shadow-[var(--shadow-card)]"
        >
          {post.isPinned && (
            <span
              title="Sabit"
              className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-ink/75 text-[var(--media-accent)]"
            >
              <PushPinIcon size={11} weight="fill" aria-hidden />
              <span className="sr-only">Sabitlenmiş not</span>
            </span>
          )}
        </NotePoster>
      </ViewTransition>
      <h2 className="mt-2.5 line-clamp-1 text-[13px] font-semibold tracking-[-0.01em] text-[var(--text-primary)] transition-colors duration-200 group-hover:text-[var(--gold)] sm:text-[14px]">
        {title}
      </h2>
      <div className="mt-1 flex min-h-[18px] items-center gap-1.5 text-[12px] font-medium text-[var(--text-muted)]">
        {post.rating > 0 ? (
          <>
            <StarIcon size={12} weight="fill" className="shrink-0 text-accent" aria-hidden />
            <span className="font-semibold text-[var(--text-secondary)] tabular-nums">
              <span className="sr-only">Puan </span>
              {formatRating(post.rating)}
            </span>
          </>
        ) : (
          <span>{getCategoryLabel(post.category)}</span>
        )}
        {/* "2022 - Devam" keeps its first year: a caption has room for one. */}
        {year && <span className="truncate">· {year}</span>}
      </div>
    </Link>
  );
});

/* ── Diary row ("Liste"): day on the left, one compact line per note ── */

export const PostListCard = React.memo(function PostListCard({
  post,
  day,
  diary = false,
  showFlags = true,
}: {
  readonly post: Post;
  /** Day of the month inside a month group; null for the pinned group. */
  readonly day: number | null;
  /** Grouped by month: the day column shows. Otherwise the full date closes the row. */
  readonly diary?: boolean;
  readonly showFlags?: boolean;
}) {
  const title = formatDisplayTitle(post.title);
  const line = [
    getCategoryLabel(post.category),
    post.years,
    formatDisplayName(post.creator),
  ].filter(Boolean);

  return (
    <Link
      href={`/posts/${post.id}`}
      className="group dn-reveal block rounded-[16px] outline-hidden [--dn-reveal-y:16px] focus-visible:ring-2 focus-visible:ring-accent/50"
    >
      <article className="flex items-center gap-3.5 rounded-[16px] px-2 py-2.5 transition-colors duration-300 group-hover:bg-[var(--bg-card)] sm:gap-5 sm:px-3">
        {diary && (
          <span className="dn-display w-8 shrink-0 text-center text-[26px] leading-none text-[var(--text-secondary)] italic tabular-nums transition-colors duration-300 group-hover:text-[var(--gold)] sm:w-10 sm:text-[32px]">
            {day ?? <PushPinIcon size={16} weight="fill" className="mx-auto" aria-hidden />}
          </span>
        )}
        <NotePoster
          image={post.image}
          category={post.category}
          title={title}
          sizes="48px"
          className="w-11 rounded-lg sm:w-12"
          titleClassName=""
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className="truncate text-[15px] font-bold tracking-[-0.02em] text-[var(--text-primary)] transition-colors duration-200 group-hover:text-[var(--gold)] sm:text-[17px]">
              {title}
            </h2>
            <span className="hidden shrink-0 items-center gap-1.5 sm:flex">
              {showFlags && <NoteFlags post={post} />}
            </span>
          </div>
          <p className="mt-0.5 truncate text-[12.5px] font-medium text-[var(--text-muted)]">
            {line.join(" · ")}
          </p>
          {/* What the wide row keeps in columns wraps under the title on small screens. */}
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 empty:hidden md:hidden">
            {post.rating > 0 && (
              <span className="sm:hidden">
                <StarRating rating={post.rating} size={11} />
              </span>
            )}
            {post.status && <StatusBadge status={post.status} tone="surface" />}
            <span className="flex items-center gap-1.5 empty:hidden sm:hidden">
              {showFlags && <NoteFlags post={post} />}
            </span>
          </div>
          {!diary && (
            <div className="mt-1.5 lg:hidden">
              <NoteRowMeta post={post} />
            </div>
          )}
        </div>
        <div className="hidden w-32 shrink-0 md:block">
          {post.status && <StatusBadge status={post.status} tone="surface" />}
        </div>
        <div className="hidden w-[76px] shrink-0 sm:block">
          {post.rating > 0 && <StarRating rating={post.rating} size={13} />}
        </div>
        {!diary && (
          <span className="hidden w-44 shrink-0 text-right lg:block">
            <NoteRowMeta post={post} />
          </span>
        )}
      </article>
    </Link>
  );
});
