import { prisma } from "@/lib/prisma";

/**
 * Ids among `postIds` that somebody other than the owner deleted (a moderation takedown).
 * The post row doesn't say who deleted it; the `post.delete` activity log does. Such notes
 * must neither show in the owner's trash nor come back through "Geri Al".
 */
export async function findTakenDownPostIds(
  postIds: readonly string[],
  ownerId: string
): Promise<Set<string>> {
  if (postIds.length === 0) return new Set();
  const logs = await prisma.activityLog.findMany({
    where: {
      action: "post.delete",
      AND: [
        // null: the admin's account is gone, the takedown still stands.
        { OR: [{ userId: null }, { userId: { not: ownerId } }] },
        { OR: postIds.map((id) => ({ metadata: { path: ["postId"], equals: id } })) },
      ],
    },
    select: { metadata: true },
  });
  return new Set(logs.map((log) => (log.metadata as { postId: string }).postId));
}
