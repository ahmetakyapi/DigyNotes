/**
 * Card grid that never ends on a lone card: the last row (or the last two) shares its width.
 * Use with `TILE_GRID` on the grid and `tileSpan(index, count)` on each cell.
 */
export const TILE_GRID = "grid grid-cols-1 gap-4 sm:grid-cols-6";

export function tileSpan(index: number, count: number): string {
  const fromEnd = count - index;
  // Two columns: an odd last card takes the whole row.
  const tablet = count > 1 && count % 2 === 1 && fromEnd === 1 ? "sm:col-span-6" : "sm:col-span-3";
  // Three columns: 4, 7, 10 … end as 2 + 2, and 2, 5, 8 … as one row of two.
  const wide = (count > 1 && count % 3 === 1 && fromEnd <= 4) || (count % 3 === 2 && fromEnd <= 2);
  return `${tablet} ${wide ? "lg:col-span-3" : "lg:col-span-2"}`;
}
