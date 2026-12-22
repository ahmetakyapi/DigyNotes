import assert from "node:assert/strict";
import test from "node:test";

import { buildRatingDistribution, getFavouriteRating } from "../src/lib/rating-distribution.ts";

const countOf = (buckets, label) => buckets.find((b) => b.label === label)?.count;

test("half stars keep their own bucket", () => {
  const buckets = buildRatingDistribution([4.5, 4.5, 5, 0.5, 3]);
  assert.equal(buckets.length, 10);
  assert.equal(countOf(buckets, "4,5"), 2);
  assert.equal(countOf(buckets, "5"), 1);
  assert.equal(countOf(buckets, "0,5"), 1);
  assert.equal(countOf(buckets, "4"), 0);
});

test("unrated notes are left out and odd values stay on the scale", () => {
  const buckets = buildRatingDistribution([0, -1, 7, 0.1]);
  assert.equal(
    buckets.reduce((sum, b) => sum + b.count, 0),
    2
  );
  assert.equal(countOf(buckets, "5"), 1);
  assert.equal(countOf(buckets, "0,5"), 1);
});

test("getFavouriteRating picks the most given score", () => {
  assert.equal(getFavouriteRating(buildRatingDistribution([4, 4, 5])).label, "4");
  assert.equal(getFavouriteRating(buildRatingDistribution([3, 5])).label, "5");
  assert.equal(getFavouriteRating(buildRatingDistribution([])), null);
});
