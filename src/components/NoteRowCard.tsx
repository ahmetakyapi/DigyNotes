"use client";

import { ViewTransition, memo } from "react";
import Link from "next/link";
import { PushPinIcon } from "@phosphor-icons/react";
import type { Post } from "@/types";
import { AvatarImage } from "@/components/AvatarImage";
import { NotePoster } from "@/components/NoteCover";
import StarRating from "@/components/StarRating";
import { StatusBadge } from "@/components/StatusBadge";
import TagBadge from "@/components/TagBadge";
import { getCategoryLabel } from "@/lib/categories";
import { formatDisplayName, formatDisplaySentence, formatDisplayTitle } from "@/lib/display-text";
import { formatNoteDate } from "@/lib/note-date";
import { categorySupportsSpoiler } from "@/lib/post-config";
import { estimateReadingTime, formatReadingTime } from "@/lib/reading-time";
import { noteCoverTransitionName } from "@/lib/view-transitions";

/** Date, after the reading time when the list carries the note body. */
export function NoteRowMeta({ post }: { readonly post: Post }) {
  // "1 dk" is true of nearly every note, so it tells nothing: only longer reads are marked.
  const minutes = post.content ? estimateReadingTime(post.content) : 0;
  const reading = minutes > 1 ? formatReadingTime(minutes) : "";
  return (
    <span className="text-[12px] font-medium whitespace-nowrap text-[var(--text-muted)] tabular-nums">
      {/* Two cards a row on a tablet leave no room for it. */}
      {reading && <span className="md:hidden lg:inline">{reading} · </span>}
      {formatNoteDate(post.date)}
    </span>
  );
}

const FLAG =
  "inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold";

/** Pinned / draft / archived. Draft and archive are the owner's business: see `flags`. */
export function NoteFlags({
  post,
  pinOnly = false,
}: {
  readonly post: Post;
  readonly pinOnly?: boolean;
}) {
  return (
    <>
      {post.isPinned && (
        <span className={`${FLAG} border-accent/25 bg-accent/8 text-accent`}>
          <PushPinIcon size={9} weight="fill" aria-hidden /> Sabit
        </span>
      )}
      {!pinOnly && post.isDraft && (
        <span className={`${FLAG} border-accent-2/30 bg-accent-2/10 text-accent-2`}>Taslak</span>
      )}
      {!pinOnly && post.isArchived && (
        <span
          className={`${FLAG} border-[var(--border)] bg-[var(--bg-raised)] text-[var(--text-muted)]`}
        >
          Arşiv
        </span>
      )}
    </>
  );
}

/**
 * The horizontal note card shared by Notlar, Kategori and Profil (two per row on desktop).
 * LAYOUT: whole 2:3 print inset on the left · category, year and status over title, creator,
 * tags and excerpt · score and date on a hairline at the bottom. The title link stretches over
 * the card, so tags and the author stay real controls on top of it.
 */
export const NoteRowCard = memo(function NoteRowCard({
  post,
  index = 0,
  showCategory = true,
  showAuthor = false,
  flags = "all",
  activeTags,
  onToggleTag,
  priority = false,
}: {
  readonly post: Post;
  /** Position in the grid: the second column rises in a moment later. */
  readonly index?: number;
  readonly showCategory?: boolean;
  readonly showAuthor?: boolean;
  /** "pin" on a profile a visitor may read, "none" in lists of other people's notes. */
  readonly flags?: "all" | "pin" | "none";
  readonly activeTags?: readonly string[];
  readonly onToggleTag?: (name: string) => void;
  readonly priority?: boolean;
}) {
  const title = formatDisplayTitle(post.title);
  const hideExcerpt = Boolean(post.hasSpoiler && categorySupportsSpoiler(post.category));
  const tags = post.tags ?? [];

  return (
    <div className={`dn-reveal h-full ${index % 2 === 1 ? "dn-reveal-late" : ""}`}>
      <article className="group relative flex h-full gap-4 rounded-[24px] border border-[var(--border)] bg-[var(--bg-card)] p-3 shadow-[var(--shadow-soft)] transition-[transform,border-color,box-shadow] duration-500 ease-out-expo hover:-translate-y-1 hover:border-[var(--text-faint)] hover:shadow-[var(--shadow-card)] sm:gap-5 sm:p-3.5">
        <ViewTransition name={noteCoverTransitionName(post.id)} share="dn-cover">
          <NotePoster
            image={post.image}
            category={post.category}
            title={title}
            imagePosition={post.imagePosition}
            sizes="(max-width: 640px) 112px, 144px"
            priority={priority}
            className="w-[112px] self-start rounded-[14px] sm:w-[144px]"
            titleClassName="text-[17px] sm:text-xl"
          />
        </ViewTransition>

        <div className="flex min-w-0 flex-1 flex-col py-1 pr-1 sm:pr-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[12.5px] font-medium text-[var(--text-muted)]">
            <span>
              {showCategory && (
                <span className="text-[var(--gold)]">{getCategoryLabel(post.category)}</span>
              )}
              {showCategory && post.years ? " · " : ""}
              {post.years}
            </span>
            {flags !== "none" && <NoteFlags post={post} pinOnly={flags === "pin"} />}
            {post.status && <StatusBadge status={post.status} tone="surface" />}
          </div>

          <h2 className="mt-2 line-clamp-2 text-[17px] leading-[1.2] font-bold tracking-[-0.025em] text-[var(--text-primary)] transition-colors duration-200 group-hover:text-[var(--gold)] sm:text-[19px] sm:leading-[1.2]">
            <Link
              href={`/posts/${post.id}`}
              className="outline-hidden after:absolute after:inset-0 after:rounded-[24px] focus-visible:after:ring-2 focus-visible:after:ring-accent/50"
            >
              {title}
            </Link>
          </h2>
          {post.creator && (
            <p className="mt-1 line-clamp-1 text-[13px] text-[var(--text-muted)]">
              {formatDisplayName(post.creator)}
            </p>
          )}

          {showAuthor && post.user && (
            <div className="mt-2 flex">
              <RowAuthor user={post.user} />
            </div>
          )}

          {tags.length > 0 && (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              {tags.slice(0, 2).map((tag) => (
                <span key={tag.id} className={onToggleTag ? "relative z-10" : undefined}>
                  <TagBadge
                    tag={tag}
                    active={activeTags?.includes(tag.name)}
                    onClick={onToggleTag}
                  />
                </span>
              ))}
              {tags.length > 2 && (
                <span className="text-[12px] text-[var(--text-muted)]">+{tags.length - 2}</span>
              )}
            </div>
          )}

          {!hideExcerpt && post.excerpt && (
            <p className="mt-2.5 hidden text-[13px] leading-[1.55] text-[var(--text-secondary)] sm:line-clamp-2">
              {formatDisplaySentence(post.excerpt)}
            </p>
          )}

          <div className="mt-auto pt-3">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-t border-[var(--border)] pt-3">
              {post.rating > 0 ? (
                <StarRating rating={post.rating} size={12} />
              ) : (
                <span className="text-[12px] text-[var(--text-muted)]">Puansız</span>
              )}
              <NoteRowMeta post={post} />
            </div>
          </div>
        </div>
      </article>
    </div>
  );
});

function RowAuthor({ user }: { readonly user: NonNullable<Post["user"]> }) {
  const content = (
    <>
      <AvatarImage
        src={user.avatarUrl}
        alt=""
        name={user.name}
        size={18}
        className="h-[18px] w-[18px] rounded-full object-cover"
        textClassName="text-[11px] font-bold text-accent"
      />
      <span className="truncate">{user.name}</span>
    </>
  );
  const className =
    "flex min-w-0 items-center gap-1.5 text-[12.5px] font-medium text-[var(--text-muted)]";
  if (!user.username) return <span className={className}>{content}</span>;
  return (
    <Link
      href={`/profile/${user.username}`}
      className={`${className} relative z-10 transition-colors hover:text-[var(--gold)]`}
    >
      {content}
    </Link>
  );
}
