import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/api-server";
import { buildRatingDistribution } from "@/lib/rating-distribution";
import { compareYears } from "@/lib/year-compare";
import { getIstanbulDateParts, getIstanbulYearStart } from "@/lib/number-format";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function getMonthLabel(month: number) {
  return ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"][
    month
  ];
}

/** Full month name for sentences ("En çok not aldığın ay Ekim"); axes keep the short one. */
function getMonthLongLabel(month: number) {
  return [
    "Ocak",
    "Şubat",
    "Mart",
    "Nisan",
    "Mayıs",
    "Haziran",
    "Temmuz",
    "Ağustos",
    "Eylül",
    "Ekim",
    "Kasım",
    "Aralık",
  ][month];
}

export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string })?.id;

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    // Years and days follow the Istanbul calendar (servers run in UTC); junk falls back to this year.
    const parsedYear = Number.parseInt(searchParams.get("year") ?? "", 10);
    const year =
      Number.isInteger(parsedYear) && parsedYear >= 1970 && parsedYear <= 2100
        ? parsedYear
        : getIstanbulDateParts(new Date()).year;

    const startDate = getIstanbulYearStart(year);
    const endDate = getIstanbulYearStart(year + 1);

    const [posts, previousPosts, allDates] = await Promise.all([
      prisma.post.findMany({
        where: {
          userId,
          isDeleted: false,
          isDraft: false,
          createdAt: { gte: startDate, lt: endDate },
        },
        select: {
          id: true,
          title: true,
          category: true,
          rating: true,
          status: true,
          image: true,
          creator: true,
          createdAt: true,
          tags: {
            include: {
              tag: { select: { name: true } },
            },
          },
        },
        orderBy: { createdAt: "asc" },
      }),
      // Only what the comparison counts.
      prisma.post.findMany({
        where: {
          userId,
          isDeleted: false,
          isDraft: false,
          createdAt: { gte: getIstanbulYearStart(year - 1), lt: startDate },
        },
        select: { createdAt: true, rating: true },
      }),
      prisma.post.findMany({
        where: { userId, isDeleted: false, isDraft: false },
        select: { createdAt: true },
      }),
    ]);

    // The choices the page offers: this year, the one asked for, and every year with notes.
    const years = Array.from(
      new Set([
        getIstanbulDateParts(new Date()).year,
        year,
        ...allDates.map((post) => getIstanbulDateParts(post.createdAt).year),
      ])
    ).sort((a, b) => b - a);

    if (posts.length === 0) {
      return NextResponse.json({
        year,
        years,
        totalPosts: 0,
        isEmpty: true,
      });
    }

    // KPI'lar
    const totalPosts = posts.length;
    const ratedPosts = posts.filter((p) => p.rating > 0);
    const avgRating =
      ratedPosts.length > 0
        ? Math.round((ratedPosts.reduce((s, p) => s + p.rating, 0) / ratedPosts.length) * 10) / 10
        : 0;

    // Kategori dağılımı
    const categoryMap = new Map<string, number>();
    posts.forEach((p) => {
      categoryMap.set(p.category, (categoryMap.get(p.category) ?? 0) + 1);
    });
    const categories = Array.from(categoryMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

    // Aylık seri
    const monthlySeries = Array.from({ length: 12 }, (_, i) => ({
      month: getMonthLabel(i),
      monthLong: getMonthLongLabel(i),
      count: 0,
    }));
    posts.forEach((p) => {
      const m = getIstanbulDateParts(p.createdAt).month;
      monthlySeries[m].count += 1;
    });

    // En aktif ay
    const busiestMonth = monthlySeries.reduce((best, cur) => (cur.count > best.count ? cur : best));

    // En çok kullanılan etiketler
    const tagMap = new Map<string, number>();
    posts.forEach((p) => {
      p.tags.forEach((pt) => {
        tagMap.set(pt.tag.name, (tagMap.get(pt.tag.name) ?? 0) + 1);
      });
    });
    const topTags = Array.from(tagMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const uniqueTagCount = tagMap.size;

    // En yüksek puanlı 5 not
    const topRated = [...posts]
      .filter((p) => p.rating > 0)
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 5)
      .map((p) => ({
        id: p.id,
        title: p.title,
        category: p.category,
        rating: p.rating,
        image: p.image,
        creator: p.creator,
      }));

    // İlk ve son not
    const firstPost = posts[0];
    const lastPost = posts[posts.length - 1];

    // Streak hesaplama (ardışık gün)
    const daySet = new Set(
      posts.map((p) => {
        const { year: y, month, day } = getIstanbulDateParts(p.createdAt);
        return `${y}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      })
    );
    const sortedDays = Array.from(daySet).sort();

    let maxStreak = 0;
    let currentStreak = 1;
    for (let i = 1; i < sortedDays.length; i++) {
      const prev = new Date(sortedDays[i - 1]);
      const curr = new Date(sortedDays[i]);
      const diffMs = curr.getTime() - prev.getTime();
      const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
      if (diffDays === 1) {
        currentStreak++;
      } else {
        maxStreak = Math.max(maxStreak, currentStreak);
        currentStreak = 1;
      }
    }
    maxStreak = Math.max(maxStreak, currentStreak);

    return NextResponse.json({
      year,
      years,
      isEmpty: false,
      totalPosts,
      avgRating,
      uniqueTagCount,
      maxStreak,
      busiestMonth: busiestMonth.count > 0 ? busiestMonth : null,
      categories,
      monthlySeries,
      topTags,
      topRated,
      comparison: compareYears(year, posts, previousPosts),
      ratingDistribution: buildRatingDistribution(posts.map((post) => post.rating)),
      firstPost: {
        id: firstPost.id,
        image: firstPost.image,
        title: firstPost.title,
        category: firstPost.category,
        createdAt: firstPost.createdAt,
      },
      lastPost: {
        id: lastPost.id,
        image: lastPost.image,
        title: lastPost.title,
        category: lastPost.category,
        createdAt: lastPost.createdAt,
      },
    });
  } catch (error) {
    return handleApiError(error, "Yıl özeti alınamadı.");
  }
}
