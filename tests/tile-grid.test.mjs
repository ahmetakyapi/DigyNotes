import assert from "node:assert/strict";
import test from "node:test";

import { tileSpan } from "../src/lib/tile-grid.ts";

const width = (cls, bp) => Number(new RegExp(`${bp}:col-span-(\\d)`).exec(cls)[1]);

test("every row of the card grid is full, on two and three columns", () => {
  for (let count = 2; count <= 14; count += 1) {
    for (const bp of ["sm", "lg"]) {
      let row = 0;
      for (let i = 0; i < count; i += 1) {
        row += width(tileSpan(i, count), bp);
        assert.ok(row <= 6, `${bp} ${count}: row overflows`);
        if (row === 6) row = 0;
      }
      assert.equal(row, 0, `${bp} ${count}: last row has a gap`);
    }
  }
});

test("a single card keeps its normal width", () => {
  assert.equal(tileSpan(0, 1), "sm:col-span-3 lg:col-span-2");
});
