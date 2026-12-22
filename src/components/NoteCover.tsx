"use client";

import { useState, type ReactNode, type SyntheticEvent } from "react";
import { ResilientImage } from "@/components/ResilientImage";
import { normalizeFixedCategory } from "@/lib/categories";
import { getPostImageSrc, isPosterCover } from "@/lib/post-image";

/**
 * Whether a cover stands whole as a print. Known from the category for films, series and
 * books; game art and own photos are only known to be upright once they have loaded.
 */
export function useFramedCover(image?: string | null, category?: string | null) {
  const [uprightSrc, setUprightSrc] = useState<string | null>(null);
  const src = image?.trim() ?? "";
  return {
    framed: isPosterCover(image, category) || (src !== "" && uprightSrc === src),
    onLoad: (event: SyntheticEvent<HTMLImageElement>) => {
      const { naturalWidth, naturalHeight } = event.currentTarget;
      if (src && naturalHeight > naturalWidth * 1.2) setUprightSrc(src);
    },
  };
}

interface NoteCoverProps {
  readonly image?: string | null;
  readonly category?: string | null;
  readonly alt: string;
  readonly imagePosition?: string | null;
  /** Rendered width of the picture itself, not of the box around it. */
  readonly sizes?: string;
  readonly priority?: boolean;
  /** Height of the box (`h-56`); the cover fills its width. */
  readonly className?: string;
  readonly children?: ReactNode;
}

/**
 * Cover for wide card slots. Posters and book covers are never cropped to a strip (that cut
 * the title and the heads off): they stand whole, as a framed print on their own blurred
 * light. Landscape pictures (games, travel, own photos) and the default covers fill the slot.
 * The parent card is the `group` the hover follows.
 */
export function NoteCover({
  image,
  category,
  alt,
  imagePosition,
  sizes = "160px",
  priority = false,
  className = "h-56",
  children,
}: NoteCoverProps) {
  const src = getPostImageSrc(image, category);
  const { framed, onLoad } = useFramedCover(image, category);

  return (
    <div className={`relative w-full overflow-hidden bg-[var(--bg-raised)] ${className}`}>
      {framed ? (
        <>
          <ResilientImage
            src={src}
            alt=""
            aria-hidden
            fill
            responsive
            sizes="64px"
            className="scale-125 object-cover opacity-70 blur-2xl saturate-150 [html.light_&]:opacity-55"
          />
          <div className="absolute top-1/2 left-1/2 aspect-[2/3] h-[86%] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[10px] border border-white/15 shadow-[var(--media-glow)] transition-transform duration-700 ease-out-expo group-hover:scale-[1.035]">
            <ResilientImage
              src={src}
              alt={alt}
              fill
              variant="tall"
              responsive
              sizes={sizes}
              priority={priority}
              className="object-cover"
              style={{ objectPosition: imagePosition ?? "center" }}
            />
          </div>
        </>
      ) : (
        <ResilientImage
          src={src}
          alt={alt}
          fill
          responsive
          sizes="(max-width: 768px) 100vw, 420px"
          priority={priority}
          onLoad={onLoad}
          className="object-cover transition-transform duration-[1200ms] ease-out-expo group-hover:scale-[1.05]"
          style={{ objectPosition: imagePosition ?? "center" }}
        />
      )}
      {children}
    </div>
  );
}

/**
 * A 2:3 print (shelf, card and list thumbnails). A note without a picture gets its title set
 * on the category's cover instead of an anonymous icon.
 */
export function NotePoster({
  image,
  category,
  title,
  imagePosition,
  sizes,
  priority = false,
  className = "",
  titleClassName = "text-lg",
  children,
}: {
  readonly image?: string | null;
  readonly category?: string | null;
  readonly title: string;
  /** Matters when a landscape picture is cropped to the print. */
  readonly imagePosition?: string | null;
  readonly sizes: string;
  readonly priority?: boolean;
  /** Width and radius; the ratio is fixed here. */
  readonly className?: string;
  /** Empty string hides the printed title (thumbnails too small to read). */
  readonly titleClassName?: string;
  readonly children?: ReactNode;
}) {
  const hasImage = Boolean(image?.trim());
  return (
    <div
      className={`relative aspect-[2/3] shrink-0 overflow-hidden border border-[var(--border)] bg-[var(--bg-raised)] ${className}`}
      data-category={normalizeFixedCategory(category) ?? undefined}
    >
      <ResilientImage
        src={getPostImageSrc(image, category)}
        alt={title}
        fill
        variant="tall"
        responsive
        sizes={sizes}
        priority={priority}
        className="object-cover transition-transform duration-[1200ms] ease-out-expo group-hover:scale-[1.04]"
        style={{ objectPosition: imagePosition ?? "center" }}
      />
      {!hasImage && titleClassName && (
        <span
          aria-hidden
          className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink via-ink/75 to-transparent px-2.5 pt-10 pb-2.5"
        >
          {/* The clamp sits on its own box: padding on a clamped one shows half of the next line. */}
          <span
            className={`dn-display line-clamp-2 pt-[0.12em] leading-[1.15] [overflow-wrap:anywhere] text-[var(--media-text-primary)] italic ${titleClassName}`}
          >
            {/* One long word ("Tutunamayanlar") steps down instead of breaking. */}
            {/\S{12,}/.test(title) ? (
              <span className={/\S{14,}/.test(title) ? "text-[0.58em]" : "text-[0.68em]"}>
                {title}
              </span>
            ) : (
              title
            )}
          </span>
        </span>
      )}
      {children}
    </div>
  );
}
