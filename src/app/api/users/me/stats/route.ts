import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/api-server";
import { getIstanbulDateKey, getIstanbulDateParts } from "@/lib/number-format";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/** Istanbul calendar month of an instant (servers run in UTC), as "YYYY-MM". */
function getMonthKey(date: Date) {
  const { year, month } = getIstanbulDateParts(date);
  return `${year}-${String(month + 1).padStart(2, "0")}`;
}

export async function GET() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string })?.id;

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Published notes only: trashed notes and drafts used to count towards every number.
    const posts = await prisma.post.findMany({
      where: { userId, isDeleted: false, isDraft: false },
      select: {
        id: true,
        category: true,
        rating: true,
        status: true,
        createdAt: true,
        tags: {
          include: {
            tag: {
              select: { name: true },
            },
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    const totalPosts = posts.length;
    const ratedPosts = posts.filter((post) => post.rating > 0);
    const avgRating =
      ratedPosts.length > 0
        ? Math.round(
            (ratedPosts.reduce((sum, post) => sum + post.rating, 0) / ratedPosts.length) * 10
          ) / 10
        : 0;

    const nowParts = getIstanbulDateParts(new Date());
    const currentYear = nowParts.year;
    const postsThisYear = posts.filter(
      (post) => getIstanbulDateParts(post.createdAt).year === currentYear
    ).length;
    const uniqueTags = new Set(posts.flatMap((post) => post.tags.map((entry) => entry.tag.name)))
      .size;

    const monthBuckets = Array.from({ length: 12 }, (_, index) => {
      // UTC midnight standing for an Istanbul calendar month, so keys and labels read it in UTC.
      const date = new Date(Date.UTC(nowParts.year, nowParts.month - (11 - index), 1));
      return {
        key: `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`,
        month: date.toLocaleDateString("tr-TR", { month: "short", timeZone: "UTC" }),
        // Sentences use the full name ("En çok not aldığın ay Ekim"), axes the short one.
        monthLong: date.toLocaleDateString("tr-TR", { month: "long", timeZone: "UTC" }),
        count: 0,
      };
    });
    const monthMap = new Map(monthBuckets.map((item) => [item.key, item]));
    posts.forEach((post) => {
      const bucket = monthMap.get(getMonthKey(post.createdAt));
      if (bucket) bucket.count += 1;
    });

    // Note calendar: notes per Istanbul day over the last 53 weeks (only days with notes;
    // the client fills the gaps). `today` ends the grid, so server and client agree.
    const today = getIstanbulDateKey(new Date());
    const calendarStart = getIstanbulDateKey(new Date(Date.now() - 371 * 86_400_000));
    const dayMap = new Map<string, number>();
    posts.forEach((post) => {
      const key = getIstanbulDateKey(post.createdAt);
      if (key >= calendarStart) dayMap.set(key, (dayMap.get(key) ?? 0) + 1);
    });

    const categoryMap = new Map<string, number>();
    const statusMap = new Map<string, number>();
    const tagMap = new Map<string, number>();
    const ratingMap = new Map<string, number>([
      ["1", 0],
      ["2", 0],
      ["3", 0],
      ["4", 0],
      ["5", 0],
    ]);

    posts.forEach((post) => {
      categoryMap.set(post.category, (categoryMap.get(post.category) ?? 0) + 1);
      statusMap.set(post.status ?? "Belirsiz", (statusMap.get(post.status ?? "Belirsiz") ?? 0) + 1);

      post.tags.forEach((entry) => {
        tagMap.set(entry.tag.name, (tagMap.get(entry.tag.name) ?? 0) + 1);
      });

      if (post.rating > 0) {
        const bucket = String(Math.min(5, Math.max(1, Math.round(post.rating))));
        ratingMap.set(bucket, (ratingMap.get(bucket) ?? 0) + 1);
      }
    });

    return NextResponse.json({
      kpis: {
        totalPosts,
        avgRating,
        postsThisYear,
        uniqueTags,
      },
      monthlySeries: monthBuckets,
      dailySeries: {
        today,
        days: Array.from(dayMap.entries()).map(([date, value]) => ({ date, value })),
      },
      categories: Array.from(categoryMap.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count),
      statuses: Array.from(statusMap.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count),
      topTags: Array.from(tagMap.entries())
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 8),
      ratingDistribution: Array.from(ratingMap.entries()).map(([label, count]) => ({
        label: `${label}★`,
        count,
      })),
    });
  } catch (error) {
    return handleApiError(error, "İstatistikler alınamadı.");
  }
}
