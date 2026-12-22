"use client";

import { ViewTransition, type ReactNode } from "react";
import Link from "next/link";
import { SparkleIcon } from "@phosphor-icons/react";
import type { Post } from "@/types";
import { AvatarImage } from "@/components/AvatarImage";
import { NoteCover } from "@/components/NoteCover";
import StarRating from "@/components/StarRating";
import { StatusBadge } from "@/components/StatusBadge";
import TagBadge from "@/components/TagBadge";
import { getCategoryLabel } from "@/lib/categories";
import { formatDisplayName, formatDisplaySentence, formatDisplayTitle } from "@/lib/display-text";
import { formatRating } from "@/lib/number-format";
import { categorySupportsSpoiler } from "@/lib/post-config";
import { noteCoverTransitionName } from "@/lib/view-transitions";

/**
 * The vertical note card shared by Keşfet, Önerilenler, etiket and koleksiyon grids.
 * LAYOUT: whole cover → category · year + status → title → creator → excerpt → tags →
 * footer (author left, score right) pinned to the bottom, so a row of cards ends on one line.
 * The title link stretches over the card; the author link and `action` sit above it.
 */
export function NoteTile({
  post,
  reason,
  showTags = false,
  footer,
  action,
}: {
  readonly post: Post;
  /** Why it was recommended, one line. */
  readonly reason?: string;
  readonly showTags?: boolean;
  /** Replaces the author on the left of the footer (own collections: the date). */
  readonly footer?: ReactNode;
  /** Button on the cover's top-right corner (e.g. remove from collection). */
  readonly action?: ReactNode;
}) {
  const title = formatDisplayTitle(post.title);
  const hideExcerpt = Boolean(post.hasSpoiler && categorySupportsSpoiler(post.category));

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-[24px] border border-[var(--border)] bg-[var(--bg-card)] transition-[transform,border-color,box-shadow] duration-500 ease-out-expo hover:-translate-y-1 hover:border-[var(--text-faint)] hover:shadow-[var(--shadow-card)]">
      <ViewTransition name={noteCoverTransitionName(post.id)} share="dn-cover">
        <NoteCover
          image={post.image}
          category={post.category}
          alt={title}
          imagePosition={post.imagePosition}
          className="h-56 shrink-0"
        />
      </ViewTransition>
      {action && <div className="absolute top-3 right-3 z-10">{action}</div>}

      <div className="flex flex-1 flex-col p-5">
        {reason && (
          <p className="mb-2.5 flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--gold)]">
            <SparkleIcon size={13} weight="fill" aria-hidden className="shrink-0" />
            <span className="line-clamp-1">{reason}</span>
          </p>
        )}
        <div className="flex min-h-6 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-[12.5px] font-medium text-[var(--text-muted)]">
          <span>
            {getCategoryLabel(post.category)}
            {post.years ? ` · ${post.years}` : ""}
          </span>
          {post.status && <StatusBadge status={post.status} tone="surface" />}
        </div>
        <h3 className="mt-2 line-clamp-2 text-lg leading-snug font-bold tracking-[-0.02em] text-[var(--text-primary)] transition-colors duration-200 group-hover:text-[var(--gold)]">
          <Link
            href={`/posts/${post.id}`}
            className="outline-hidden after:absolute after:inset-0 after:rounded-[24px] focus-visible:after:ring-2 focus-visible:after:ring-accent/50 focus-visible:after:ring-inset"
          >
            {title}
          </Link>
        </h3>
        {post.creator && (
          <p className="mt-1 line-clamp-1 text-[13px] text-[var(--text-muted)]">
            {formatDisplayName(post.creator)}
          </p>
        )}
        {!hideExcerpt && post.excerpt && (
          <p className="mt-3 line-clamp-2 text-sm leading-6 text-[var(--text-secondary)]">
            {formatDisplaySentence(post.excerpt)}
          </p>
        )}
        {showTags && post.tags && post.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {post.tags.slice(0, 3).map((tag) => (
              <TagBadge key={tag.id} tag={tag} />
            ))}
          </div>
        )}

        <div className="mt-auto pt-4">
          <div className="flex min-h-10 items-center justify-between gap-3 border-t border-[var(--border)] pt-3.5">
            {footer ?? <TileAuthor user={post.user} />}
            {post.rating > 0 && (
              <span className="flex shrink-0 items-center gap-2">
                <StarRating rating={post.rating} size={12} decorative />
                <span className="text-[12.5px] font-semibold text-[var(--text-secondary)]">
                  {formatRating(post.rating)}
                </span>
              </span>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

function TileAuthor({ user }: { readonly user: Post["user"] }) {
  if (!user) {
    return <span className="text-[12.5px] font-medium text-[var(--text-muted)]">Topluluktan</span>;
  }
  const content = (
    <>
      <span className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent/20">
        <AvatarImage
          src={user.avatarUrl}
          alt=""
          name={user.name}
          size={24}
          className="h-full w-full object-cover"
          textClassName="text-[11px] font-bold text-accent"
        />
      </span>
      <span className="truncate">{user.username ? `@${user.username}` : user.name}</span>
    </>
  );
  const className =
    "flex min-w-0 items-center gap-2 text-[12.5px] font-medium text-[var(--text-muted)]";
  if (!user.username) return <span className={className}>{content}</span>;
  return (
    <Link
      href={`/profile/${user.username}`}
      className={`${className} relative z-10 rounded-full transition-colors duration-200 hover:text-[var(--gold)]`}
    >
      {content}
    </Link>
  );
}

/** Same box as the tile, so nothing jumps when the notes arrive. */
export function NoteTileSkeleton() {
  return (
    <div
      aria-hidden
      className="h-[430px] animate-pulse overflow-hidden rounded-[24px] border border-[var(--border)] bg-[var(--bg-card)]"
    >
      <div className="h-56 bg-[var(--bg-raised)]" />
    </div>
  );
}
