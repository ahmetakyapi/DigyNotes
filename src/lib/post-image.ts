import { normalizeFixedCategory, type FixedCategory } from "./categories";

export const DEFAULT_POST_IMAGE = "/default-post-cover.svg";
export const DEFAULT_POST_IMAGE_WIDE = "/default-post-cover-wide.svg";

const CATEGORY_DEFAULT_IMAGES: Record<FixedCategory, string> = {
  movies: "/defaults/movies.svg",
  series: "/defaults/series.svg",
  game: "/defaults/game.svg",
  book: "/defaults/book.svg",
  travel: "/defaults/travel.svg",
  other: "/defaults/other.svg",
};

export function getCategoryDefaultImage(category?: string | null): string {
  const normalized = normalizeFixedCategory(category);
  return CATEGORY_DEFAULT_IMAGES[normalized as FixedCategory] ?? DEFAULT_POST_IMAGE;
}

export function getPostImageSrc(image?: string | null, category?: string | null) {
  const normalized = image?.trim();
  return normalized ? normalized : getCategoryDefaultImage(category);
}

/**
 * Bozuk veya eksik görseller için yatay (landscape) placeholder döner.
 * Kart ve liste görünümlerinde kullanılmak üzere tasarlanmıştır.
 */
export function getWideFallbackSrc(): string {
  return DEFAULT_POST_IMAGE_WIDE;
}

const POSTER_CATEGORIES: ReadonlySet<FixedCategory> = new Set<FixedCategory>([
  "movies",
  "series",
  "book",
]);

/**
 * Whether a note's own picture is an upright poster or book cover. Film, series and book
 * search results are; game art (RAWG), places and free notes are landscape or unknown.
 */
export function isPosterCover(image?: string | null, category?: string | null): boolean {
  if (!image?.trim()) return false;
  const normalized = normalizeFixedCategory(category);
  return normalized !== null && POSTER_CATEGORIES.has(normalized);
}
