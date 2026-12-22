"use client";
import type { KeyboardEvent } from "react";
import { StarIcon, StarHalfIcon } from "@phosphor-icons/react";
import { formatRating } from "@/lib/number-format";

interface StarRatingProps {
  rating: number;
  interactive?: boolean;
  onRate?: (value: number) => void;
  size?: number;
  /** "onMedia": stars sit on a dark photo/scrim — lavender in both themes
      (the light theme's violet accent vanished on dark covers). */
  tone?: "default" | "onMedia";
  /** The number stands next to the stars: screen readers skip them. */
  decorative?: boolean;
}

export default function StarRating({
  rating,
  interactive = false,
  onRate,
  size = 16,
  tone = "default",
  decorative = false,
}: StarRatingProps) {
  const on = tone === "onMedia" ? "text-[#b9a8ff]" : "text-accent";
  const off = tone === "onMedia" ? "text-white/35" : "text-[var(--text-faint)]";
  const fullStars = Math.floor(rating);
  const hasHalf = rating % 1 >= 0.5;

  if (interactive) {
    /* Keyboard: arrows move half a star, Home clears, End gives five (ARIA slider pattern). */
    const handleKeyDown = (event: KeyboardEvent<HTMLSpanElement>) => {
      const step =
        event.key === "ArrowRight" || event.key === "ArrowUp"
          ? 0.5
          : event.key === "ArrowLeft" || event.key === "ArrowDown"
            ? -0.5
            : null;
      let next: number | null = null;
      if (step !== null) next = Math.min(5, Math.max(0, Math.round((rating + step) * 2) / 2));
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = 5;
      if (next === null) return;
      event.preventDefault();
      onRate?.(next);
    };

    return (
      <span
        role="slider"
        tabIndex={0}
        aria-label="Puan"
        aria-valuemin={0}
        aria-valuemax={5}
        aria-valuenow={rating}
        aria-valuetext={rating > 0 ? `${formatRating(rating)} / 5` : "Puan yok"}
        onKeyDown={handleKeyDown}
        className="flex items-center gap-0.5 rounded-full focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:outline-hidden"
      >
        {Array.from({ length: 5 }, (_, i) => {
          const starNum = i + 1;
          return (
            <span
              key={starNum}
              aria-hidden
              className="relative inline-block cursor-pointer"
              style={{ fontSize: size, lineHeight: 1 }}
            >
              <span
                className="absolute top-0 left-0 z-10 h-full w-1/2"
                onClick={() => onRate?.(starNum - 0.5)}
              />
              <span
                className="absolute top-0 right-0 z-10 h-full w-1/2"
                onClick={() => onRate?.(starNum)}
              />
              {starNum <= fullStars ? (
                <StarIcon size={size} weight="fill" className={on} />
              ) : starNum === fullStars + 1 && hasHalf ? (
                <StarHalfIcon size={size} weight="fill" className={on} />
              ) : (
                <StarIcon size={size} className={off} />
              )}
            </span>
          );
        })}
      </span>
    );
  }

  return (
    <span
      className="flex items-center gap-0.5"
      {...(decorative
        ? { "aria-hidden": true }
        : {
            role: "img",
            "aria-label": rating > 0 ? `5 üzerinden ${formatRating(rating)} puan` : "Puan yok",
          })}
    >
      {Array.from({ length: 5 }, (_, i) => {
        const starNum = i + 1;
        return starNum <= fullStars ? (
          <StarIcon key={starNum} size={size} weight="fill" className={on} />
        ) : starNum === fullStars + 1 && hasHalf ? (
          <StarHalfIcon key={starNum} size={size} weight="fill" className={on} />
        ) : (
          <StarIcon key={starNum} size={size} className={off} />
        );
      })}
    </span>
  );
}
