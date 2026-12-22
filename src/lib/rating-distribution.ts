/*
  How often each score was given, in the half-star steps the rating control offers
  (0,5 … 5). Rounding to whole stars counted a 4,5 as a 5 and hid the scale people use.
*/
import { formatRating } from "./number-format";

export interface RatingBucket {
  /** "4,5": Turkish decimal comma, as everywhere in the UI. */
  label: string;
  value: number;
  count: number;
}

export function buildRatingDistribution(ratings: readonly number[]): RatingBucket[] {
  const buckets = Array.from({ length: 10 }, (_, i) => {
    const value = (i + 1) / 2;
    return { label: formatRating(value), value, count: 0 };
  });
  for (const rating of ratings) {
    if (!(rating > 0)) continue; // 0 = not rated
    const step = Math.min(10, Math.max(1, Math.round(rating * 2)));
    buckets[step - 1].count += 1;
  }
  return buckets;
}

/** The score given most often; the higher one wins a tie. Null when nothing is rated. */
export function getFavouriteRating(buckets: readonly RatingBucket[]): RatingBucket | null {
  let best: RatingBucket | null = null;
  for (const bucket of buckets) {
    if (bucket.count > 0 && (!best || bucket.count >= best.count)) best = bucket;
  }
  return best;
}
