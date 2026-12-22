"use client";

import { NotePoster } from "@/components/NoteCover";
import StarRating from "@/components/StarRating";
import { getCategoryLabel } from "@/lib/categories";
import { OptionalHint } from "./composer-utils";
import { composerCard, composerHint, composerInputClass, composerLabel } from "./composer-styles";

interface CoverCardProps {
  readonly idPrefix: string;
  readonly image: string;
  readonly imagePosition: string;
  readonly title: string;
  readonly category: string;
  readonly years: string;
  readonly rating: number;
  readonly flashed?: boolean;
  readonly onImageChange: (value: string) => void;
}

/** Half an address is not a picture yet; the preview waits for something loadable. */
function previewable(image: string) {
  const value = image.trim();
  return /^https?:\/\/[^/]+\.[^/]+\/./.test(value) || /^\/(?!\/)/.test(value) ? value : "";
}

/* LAYOUT: the note as it will stand on the shelf (print + title, year, stars), updating while
   the form is filled in, and under it the cover's address. */
export function CoverCard({
  idPrefix,
  image,
  imagePosition,
  title,
  category,
  years,
  rating,
  flashed,
  onImageChange,
}: CoverCardProps) {
  const cover = previewable(image);
  return (
    <div className={composerCard}>
      <div className="mb-5 flex items-end gap-4 lg:block">
        <NotePoster
          key={cover || category}
          image={cover}
          category={category}
          title={title.trim() || "Notun"}
          imagePosition={imagePosition}
          sizes="200px"
          titleClassName="text-base lg:text-2xl"
          className="w-24 rounded-xl shadow-[var(--media-glow)] lg:mx-auto lg:w-[180px]"
        />
        <div className="min-w-0 lg:mt-4 lg:text-center">
          <p className="line-clamp-2 font-semibold tracking-[-0.01em] text-[var(--text-primary)]">
            {title.trim() || "Rafta Böyle Görünecek"}
          </p>
          <p className="mt-0.5 truncate text-[12.5px] text-[var(--text-muted)]">
            {[getCategoryLabel(category), years.trim()].filter(Boolean).join(" · ")}
          </p>
          {rating > 0 && (
            <div className="mt-2 flex lg:justify-center">
              <StarRating rating={rating} size={14} />
            </div>
          )}
        </div>
      </div>

      <label htmlFor={`${idPrefix}-cover`} className={composerLabel}>
        Kapak Bağlantısı
        <OptionalHint />
      </label>
      <input
        id={`${idPrefix}-cover`}
        type="url"
        inputMode="url"
        value={image}
        onChange={(event) => onImageChange(event.target.value)}
        className={composerInputClass({ flashed })}
        placeholder="https://..."
      />
      {!image.trim() && (
        <p className={composerHint}>Boş bırakırsan kategorinin kapağı kullanılır.</p>
      )}
    </div>
  );
}
