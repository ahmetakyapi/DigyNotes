"use client";

import Link from "next/link";
import { ArrowUpRightIcon, StackIcon } from "@phosphor-icons/react";
import { Collection } from "@/types";
import { formatDisplaySentence, formatDisplayTitle } from "@/lib/display-text";
import { getPostImageSrc } from "@/lib/post-image";
import { NotePoster } from "@/components/NoteCover";
import { ResilientImage } from "@/components/ResilientImage";

/* Fixed zone: profiles render these cards on the server first (hydration). */
function formatDate(value: string) {
  return new Date(value).toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Europe/Istanbul",
  });
}

/* Fan positions by number of covers: the first note stands in front, the others lean out
   behind it and spread a little on hover (rotate/translate only). */
const FAN = [
  ["z-20 group-hover:scale-[1.03]"],
  [
    "z-20 -ml-9 -rotate-[4deg] group-hover:-translate-x-[60%]",
    "z-10 ml-9 rotate-[5deg] scale-95 group-hover:-translate-x-[38%]",
  ],
  [
    "z-20 group-hover:scale-[1.03]",
    "z-10 -ml-[84px] -rotate-[7deg] scale-90 group-hover:-translate-x-[62%]",
    "z-10 ml-[84px] rotate-[7deg] scale-90 group-hover:-translate-x-[38%]",
  ],
] as const;

/*
  LAYOUT: Collection card. TOP: up to three whole covers fanned on their own blurred light,
  note count top right. BODY: title, description, optional owner. FOOTER: hairline, update
  date + arrow that nudges on hover.
*/
export default function CollectionCard({
  collection,
  href,
  showOwner = false,
}: {
  collection: Collection;
  href: string;
  showOwner?: boolean;
}) {
  const previewPosts = collection.posts.slice(0, 3);
  const displayTitle = formatDisplayTitle(collection.title);
  const displayDescription = formatDisplaySentence(collection.description);

  return (
    <Link
      href={href}
      className="group flex h-full flex-col overflow-hidden rounded-[24px] border border-[var(--border)] bg-[var(--bg-card)] transition-colors duration-500 ease-out-expo hover:border-[var(--text-faint)]"
    >
      <div className="relative h-56 shrink-0 overflow-hidden bg-[var(--bg-raised)]">
        {previewPosts.length > 0 ? (
          <>
            <ResilientImage
              src={getPostImageSrc(previewPosts[0].image, previewPosts[0].category)}
              alt=""
              aria-hidden
              fill
              responsive
              sizes="64px"
              className="scale-125 object-cover opacity-70 blur-2xl saturate-150 [html.light_&]:opacity-55"
            />
            {previewPosts.map((post, index) => (
              <div
                key={post.id}
                className={`absolute top-1/2 left-1/2 w-[112px] -translate-x-1/2 -translate-y-1/2 transition-transform duration-700 ease-out-expo ${FAN[previewPosts.length - 1][index]}`}
              >
                <NotePoster
                  image={post.image}
                  category={post.category}
                  title={formatDisplayTitle(post.title)}
                  sizes="112px"
                  className="w-full rounded-[10px] border-white/15 shadow-[var(--media-glow)]"
                  titleClassName="text-base"
                />
              </div>
            ))}
          </>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2.5 bg-[radial-gradient(circle_at_top,rgb(var(--gold-rgb)/0.14),transparent_60%)] text-[12.5px] font-medium text-[var(--text-muted)]">
            <StackIcon size={26} weight="duotone" aria-hidden />
            Boş Koleksiyon
          </div>
        )}
        <span className="absolute top-3 right-3 rounded-full bg-ink/75 px-2.5 py-1 text-[12.5px] font-medium text-[var(--media-text-primary)]">
          {collection.postCount} not
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-2 text-xl leading-tight font-bold tracking-[-0.03em] text-[var(--text-primary)]">
          {displayTitle}
        </h3>
        {collection.description && (
          <p className="mt-2 line-clamp-2 text-sm leading-6 text-[var(--text-muted)]">
            {displayDescription}
          </p>
        )}

        {showOwner && collection.owner && (
          <p className="mt-3 text-[12.5px] font-medium text-[var(--text-muted)]">
            {collection.owner.name}
            {collection.owner.username ? ` · @${collection.owner.username}` : ""}
          </p>
        )}

        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between border-t border-[var(--border)] pt-4">
            <span className="text-[12.5px] font-medium text-[var(--text-muted)]">
              Güncellendi {formatDate(collection.updatedAt)}
            </span>
            <ArrowUpRightIcon
              size={16}
              weight="bold"
              className="text-[var(--text-muted)] transition duration-500 ease-out-expo group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--gold)]"
            />
          </div>
        </div>
      </div>
    </Link>
  );
}
