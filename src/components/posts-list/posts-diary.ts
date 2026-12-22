/*
  Diary order for the list view: notes under the month they were written in (Istanbul time,
  like every calendar bucket), each with its day. No per-month totals: the list pages, so a
  count of the loaded slice would be wrong (ERR-DATA-013).
*/
import type { Post } from "@/types";
import { getIstanbulDateParts } from "@/lib/number-format";

export interface DiaryGroup<T> {
  key: string;
  /** "Aralık 2026", or "Sabitlenenler" for the pinned notes that lead the default order. */
  label: string;
  items: { post: T; day: number | null }[];
}

const MONTH = new Intl.DateTimeFormat("tr-TR", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export function groupPostsByMonth<T extends Pick<Post, "createdAt" | "isPinned">>(
  posts: readonly T[],
  { pinnedFirst = false }: { pinnedFirst?: boolean } = {}
): DiaryGroup<T>[] {
  const groups: DiaryGroup<T>[] = [];
  const add = (key: string, label: string, post: T, day: number | null) => {
    const last = groups[groups.length - 1];
    if (last?.key === key) last.items.push({ post, day });
    else groups.push({ key, label, items: [{ post, day }] });
  };

  for (const post of posts) {
    if (pinnedFirst && post.isPinned) {
      add("pinned", "Sabitlenenler", post, null);
      continue;
    }
    const created = new Date(post.createdAt);
    if (Number.isNaN(created.getTime())) {
      add("unknown", "Tarihsiz", post, null);
      continue;
    }
    const { year, month, day } = getIstanbulDateParts(created);
    add(`${year}-${month}`, MONTH.format(new Date(Date.UTC(year, month, 1))), post, day);
  }
  return groups;
}
