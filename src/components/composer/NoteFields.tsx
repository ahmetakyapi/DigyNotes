"use client";

import { ArrowCounterClockwiseIcon, ArrowUpRightIcon } from "@phosphor-icons/react";
import PlaceSearch, { type PlaceResult } from "@/components/PlaceSearch";
import StarRating from "@/components/StarRating";
import { getStatusOptions } from "@/components/StatusBadge";
import { isTravelCategory } from "@/lib/categories";
import { getExternalRatingMeta } from "@/lib/external-rating";
import { buildOpenStreetMapLink, formatCoordinate } from "@/lib/maps";
import { formatRating } from "@/lib/number-format";
import { getPostCategoryFormConfig } from "@/lib/post-form";
import { ChoicePills } from "./ChoicePills";
import { OptionalHint } from "./composer-utils";
import { composerCard, composerHint, composerInputClass, composerLabel } from "./composer-styles";

const NO_FIELDS: ReadonlySet<string> = new Set();

interface NoteFieldsProps {
  /** "np" or "ep": prefix of the field ids. */
  readonly idPrefix: string;
  readonly category: string;
  readonly title: string;
  readonly titlePlaceholder?: string;
  readonly status: string;
  readonly rating: number;
  readonly externalRating: number | null;
  readonly creator: string;
  readonly years: string;
  readonly lat: number | null;
  readonly lng: number | null;
  readonly locationLabel: string;
  readonly flashFields?: ReadonlySet<string>;
  readonly invalidFields: ReadonlySet<string>;
  readonly onTitleChange: (value: string) => void;
  readonly onStatusChange: (value: string) => void;
  readonly onRatingChange: (value: number) => void;
  readonly onCreatorChange: (value: string) => void;
  readonly onYearsChange: (value: string) => void;
  /** Left out on /new-post, where the search at the top already picks the place. */
  readonly onPlaceSelect?: (place: PlaceResult) => void;
}

/* LAYOUT: what the note is about, in one card — title, status pills beside the stars,
   creator and year side by side, the place for travel notes. */
export function NoteFields({
  idPrefix,
  category,
  title,
  titlePlaceholder,
  status,
  rating,
  externalRating,
  creator,
  years,
  lat,
  lng,
  locationLabel,
  flashFields = NO_FIELDS,
  invalidFields,
  onTitleChange,
  onStatusChange,
  onRatingChange,
  onCreatorChange,
  onYearsChange,
  onPlaceSelect,
}: NoteFieldsProps) {
  const config = getPostCategoryFormConfig(category);
  const statusOptions = getStatusOptions(category);
  // A legacy status outside today's list stays selectable instead of silently vanishing.
  const options =
    !status || statusOptions.includes(status) ? statusOptions : [status, ...statusOptions];
  const external = getExternalRatingMeta(category);
  const hasLocation = typeof lat === "number" && typeof lng === "number";

  return (
    <div className={`${composerCard} space-y-6`}>
      <div>
        <label htmlFor={`${idPrefix}-title`} className={composerLabel}>
          Başlık
        </label>
        <input
          id={`${idPrefix}-title`}
          type="text"
          value={title}
          onChange={(event) => onTitleChange(event.target.value)}
          className={composerInputClass({
            flashed: flashFields.has("title"),
            invalid: invalidFields.has("title"),
          })}
          aria-invalid={invalidFields.has("title") || undefined}
          placeholder={titlePlaceholder}
        />
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <ChoicePills
          id={`${idPrefix}-status`}
          label="Durum"
          value={status}
          options={options.map((option) => ({ value: option, label: option }))}
          onChange={onStatusChange}
        />
        <div>
          <p className={composerLabel}>Puanın</p>
          <div className="flex min-h-10 flex-wrap items-center gap-x-3 gap-y-1">
            <StarRating rating={rating} interactive onRate={onRatingChange} size={30} />
            {rating > 0 ? (
              <>
                <span className="dn-display text-2xl leading-none text-[var(--text-primary)] italic">
                  {formatRating(rating)}
                </span>
                <button
                  type="button"
                  onClick={() => onRatingChange(0)}
                  className="-my-1 inline-flex cursor-pointer items-center justify-center gap-2 rounded-full px-2.5 py-2 text-[12.5px] font-medium text-[var(--text-muted)] transition-colors duration-200 ease-out-expo hover:text-[var(--danger)] focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:outline-hidden"
                >
                  <ArrowCounterClockwiseIcon size={13} weight="bold" aria-hidden />
                  Sıfırla
                </button>
              </>
            ) : (
              <span className="text-[13px] text-[var(--text-muted)]">Henüz vermedin</span>
            )}
          </div>
          {externalRating !== null && externalRating > 0 && (
            <p className={composerHint}>
              {external.source} puanı {formatRating(externalRating)}/{external.scale}
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {config.showCreator && (
          <div>
            <label htmlFor={`${idPrefix}-creator`} className={composerLabel}>
              {config.creatorLabel}
              <OptionalHint />
            </label>
            <input
              id={`${idPrefix}-creator`}
              type="text"
              value={creator}
              onChange={(event) => onCreatorChange(event.target.value)}
              className={composerInputClass({ flashed: flashFields.has("creator") })}
            />
          </div>
        )}
        <div>
          <label htmlFor={`${idPrefix}-years`} className={composerLabel}>
            {config.yearsLabel}
            <OptionalHint />
          </label>
          <input
            id={`${idPrefix}-years`}
            type="text"
            value={years}
            onChange={(event) => onYearsChange(event.target.value)}
            className={composerInputClass({ flashed: flashFields.has("years") })}
            placeholder={config.yearsPlaceholder}
          />
        </div>
      </div>

      {isTravelCategory(category) && (onPlaceSelect || hasLocation) && (
        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-[13px] font-medium text-[var(--text-secondary)]">Konum</p>
            {hasLocation && (
              <a
                href={buildOpenStreetMapLink(lat, lng)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[var(--gold)] hover:underline"
              >
                Haritada Aç
                <ArrowUpRightIcon size={12} weight="bold" aria-hidden />
              </a>
            )}
          </div>
          {onPlaceSelect && <PlaceSearch onSelect={onPlaceSelect} />}
          <p className={composerHint}>
            {hasLocation
              ? `${locationLabel || title || "Seçilen yer"} · ${formatCoordinate(lat)}, ${formatCoordinate(lng)}`
              : "Bir yer seçersen notun haritada da görünür."}
          </p>
        </div>
      )}
    </div>
  );
}
