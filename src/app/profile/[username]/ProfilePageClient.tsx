"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSession } from "next-auth/react";
import { Collection, Post, Tag } from "@/types";
import StarRating from "@/components/StarRating";
import { StatusBadge } from "@/components/StatusBadge";
import TagBadge from "@/components/TagBadge";
import FollowButton from "@/components/FollowButton";
import FollowListModal from "@/components/FollowListModal";
import CollectionCard from "@/components/CollectionCard";
import { getCategoryLabel } from "@/lib/categories";
import { formatDisplayTitle } from "@/lib/display-text";
import { formatRating } from "@/lib/number-format";
import { formatFullDateTime, formatRelativeTime } from "@/lib/relative-time";
import { foldSearchText } from "@/lib/text";
import { getPostImageSrc } from "@/lib/post-image";
import { ResilientImage } from "@/components/ResilientImage";
import { AvatarImage } from "@/components/AvatarImage";
import { PushPin } from "@phosphor-icons/react";
import { formatNoteDate } from "@/lib/note-date";

interface PublicUser {
  id: string;
  name: string;
  username: string;
  bio: string | null;
  avatarUrl: string | null;
  isPublic: boolean;
  createdAt: string;
  /** Newest published note; the exact last sign-in is no longer public. */
  lastNoteAt: string | null;
  /** Label of the category with the most published notes ("Diğer" skipped). */
  topCategory?: string | null;
  postCount: number;
  avgRating: number;
  followerCount: number;
  followingCount: number;
  isFollowing: boolean;
}

interface PrivateProfile {
  name: string;
  username: string;
  avatarUrl: string | null;
}

/** What page.tsx read on the server (`getProfilePageData`, JSON-serialised). */
export type ProfileInitialData =
  | { kind: "ok"; data: { user: PublicUser; posts: Post[]; collections: Collection[] } }
  | { kind: "private"; profile: PrivateProfile };

/* Joined stamp: month and year are enough; fixed zone so the server's first render
   and the browser agree (hydration). */
const JOINED_FORMAT: Intl.DateTimeFormatOptions = {
  year: "numeric",
  month: "long",
  timeZone: "Europe/Istanbul",
};

export default function ProfilePageClient({
  username,
  initialData,
}: {
  readonly username: string;
  readonly initialData?: ProfileInitialData;
}) {
  const { data: session } = useSession();
  const currentUser = session?.user as { id?: string; name?: string } | undefined;
  const seeded = initialData?.kind === "ok" ? initialData.data : null;
  const [user, setUser] = useState<PublicUser | null>(seeded?.user ?? null);
  const [followerCount, setFollowerCount] = useState(seeded?.user.followerCount ?? 0);
  const [isFollowingProfile, setIsFollowingProfile] = useState(Boolean(seeded?.user.isFollowing));
  const [posts, setPosts] = useState<Post[]>(seeded?.posts ?? []);
  const [collections, setCollections] = useState<Collection[]>(seeded?.collections ?? []);
  const [loading, setLoading] = useState(!initialData);
  const [notFound, setNotFound] = useState(false);
  const [privateProfile, setPrivateProfile] = useState<PrivateProfile | null>(
    initialData?.kind === "private" ? initialData.profile : null
  );
  const [followModal, setFollowModal] = useState<"followers" | "following" | null>(null);
  const [activeTab, setActiveTab] = useState<"posts" | "collections" | "liked">("posts");
  const [searchQuery, setSearchQuery] = useState("");
  const [likedPosts, setLikedPosts] = useState<Post[]>([]);
  const [likedLoading, setLikedLoading] = useState(false);
  const [likedLoaded, setLikedLoaded] = useState(false);
  const [likedFailed, setLikedFailed] = useState(false);
  const [likedCursor, setLikedCursor] = useState<string | null>(null);
  const [loadingMoreLiked, setLoadingMoreLiked] = useState(false);
  const [moreLikedFailed, setMoreLikedFailed] = useState(false);
  const [loadingMorePosts, setLoadingMorePosts] = useState(false);
  const [morePostsFailed, setMorePostsFailed] = useState(false);

  useEffect(() => {
    // Server already supplied this profile (page.tsx); no second round trip.
    if (initialData) return;
    setNotFound(false);
    setPrivateProfile(null);
    fetch(`/api/users/${username}`)
      .then(async (r) => {
        if (r.status === 403) {
          const body = await r.json().catch(() => null);
          if (body?.isPrivate && body.profile) {
            setPrivateProfile(body.profile);
          } else {
            setNotFound(true);
          }
          setLoading(false);
          return null;
        }
        if (!r.ok) {
          setNotFound(true);
          setLoading(false);
          return null;
        }
        return r.json();
      })
      .then((data) => {
        if (!data) return;
        setUser(data.user);
        setFollowerCount(data.user.followerCount);
        setIsFollowingProfile(Boolean(data.user.isFollowing));
        setPosts(data.posts);
        setCollections(Array.isArray(data.collections) ? data.collections : []);
        setLoading(false);
      })
      .catch(() => {
        setNotFound(true);
        setLoading(false);
      });
  }, [username, initialData]);

  useEffect(() => {
    setSearchQuery("");
  }, [activeTab, username]);

  // Beğenilen postları yalnızca "liked" tab'a ilk geçişte yükle
  useEffect(() => {
    if (activeTab !== "liked" || likedLoaded) return;
    setLikedLoading(true);
    fetch(`/api/users/${encodeURIComponent(username)}/liked-posts?limit=50`)
      .then((r) => {
        if (!r.ok) throw new Error(`API ${r.status}`);
        return r.json();
      })
      .then((data) => {
        setLikedPosts(Array.isArray(data.posts) ? data.posts : []);
        setLikedCursor(typeof data.nextCursor === "string" ? data.nextCursor : null);
        setLikedLoaded(true);
      })
      .catch(() => {
        // A failed request is not "no likes": show the error state with a retry.
        setLikedFailed(true);
        setLikedLoaded(true);
      })
      .finally(() => setLikedLoading(false));
  }, [activeTab, username, likedLoaded]);

  const retryLiked = () => {
    setLikedFailed(false);
    setLikedLoading(true);
    setLikedLoaded(false);
  };

  const loadMoreLiked = async () => {
    if (loadingMoreLiked || !likedCursor) return;
    setLoadingMoreLiked(true);
    setMoreLikedFailed(false);
    try {
      const res = await fetch(
        `/api/users/${encodeURIComponent(username)}/liked-posts?limit=50&cursor=${encodeURIComponent(likedCursor)}`
      );
      if (!res.ok) throw new Error(`API ${res.status}`);
      const data = (await res.json()) as { posts?: Post[]; nextCursor?: string | null };
      const incoming = Array.isArray(data.posts) ? data.posts : [];
      setLikedPosts((prev) => {
        const ids = new Set(prev.map((post) => post.id));
        return [...prev, ...incoming.filter((post) => !ids.has(post.id))];
      });
      setLikedCursor(typeof data.nextCursor === "string" ? data.nextCursor : null);
    } catch {
      setMoreLikedFailed(true);
    } finally {
      setLoadingMoreLiked(false);
    }
  };

  const joinedDate = user ? new Date(user.createdAt).toLocaleString("tr-TR", JOINED_FORMAT) : "";
  // The first page holds 30 notes; the profile used to stop there ("30 / 30 not" of 34).
  const hasMorePosts = Boolean(user && posts.length < user.postCount && !morePostsFailed);

  const loadMorePosts = async () => {
    if (loadingMorePosts) return;
    setLoadingMorePosts(true);
    try {
      const res = await fetch(
        `/api/users/${encodeURIComponent(username)}/posts?offset=${posts.length}`
      );
      if (!res.ok) throw new Error(`API ${res.status}`);
      const data = (await res.json()) as { posts?: Post[]; hasMore?: boolean };
      const incoming = Array.isArray(data.posts) ? data.posts : [];
      setPosts((prev) => {
        const ids = new Set(prev.map((post) => post.id));
        return [...prev, ...incoming.filter((post) => !ids.has(post.id))];
      });
      if (incoming.length === 0 || data.hasMore === false) {
        setUser((prev) => (prev ? { ...prev, postCount: posts.length + incoming.length } : prev));
      }
    } catch {
      setMorePostsFailed(true);
    } finally {
      setLoadingMorePosts(false);
    }
  };
  // Counted on the server over every published note, not over the loaded page.
  const topCategory = user?.topCategory ?? null;

  const coverImages = useMemo(
    () =>
      posts
        .map((p) => p.image)
        // Remote covers and the site's own paths (never protocol-relative URLs).
        .filter(
          (src): src is string =>
            typeof src === "string" && (/^https?:\/\//.test(src) || /^\/(?!\/)/.test(src))
        )
        .slice(0, 12),
    [posts]
  );
  const normalizedProfileQuery = foldSearchText(searchQuery.trim());
  const filteredPosts = useMemo(
    () => posts.filter((post) => postMatchesProfileQuery(post, normalizedProfileQuery)),
    [normalizedProfileQuery, posts]
  );
  const filteredCollections = useMemo(
    () =>
      collections.filter((collection) => {
        if (!normalizedProfileQuery) return true;
        return (
          foldSearchText(collection.title).includes(normalizedProfileQuery) ||
          foldSearchText(collection.description).includes(normalizedProfileQuery) ||
          collection.posts.some((post) =>
            foldSearchText(post.title).includes(normalizedProfileQuery)
          )
        );
      }),
    [collections, normalizedProfileQuery]
  );

  const filteredLikedPosts = useMemo(
    () => likedPosts.filter((post) => postMatchesProfileQuery(post, normalizedProfileQuery)),
    [likedPosts, normalizedProfileQuery]
  );

  // Tab-dependent computed values (avoids nested ternary in JSX)
  const tabMeta = useMemo(() => {
    if (activeTab === "posts") {
      return {
        label: "Notlar",
        // Search covers the loaded notes only; say so while more are left (ERR-DATA-013).
        count: normalizedProfileQuery
          ? `${filteredPosts.length} / ${posts.length} not${hasMorePosts ? " (yüklenen notlarda)" : ""}`
          : `${user?.postCount ?? posts.length} not`,
        placeholder: "Not, kategori ya da etiket ara...",
      };
    }
    if (activeTab === "collections") {
      return {
        label: "Koleksiyonlar",
        count: `${filteredCollections.length} / ${collections.length} koleksiyon`,
        placeholder: "Koleksiyon ya da not ara...",
      };
    }
    return {
      label: "Beğenilen Notlar",
      count: likedLoading
        ? "Yükleniyor…"
        : likedFailed
          ? "Yüklenemedi"
          : normalizedProfileQuery
            ? `${filteredLikedPosts.length} / ${likedPosts.length} beğenilen not${likedCursor ? " (yüklenen notlarda)" : ""}`
            : `${likedPosts.length}${likedCursor ? "+" : ""} beğenilen not`,
      placeholder: "Beğenilen notlarda ara...",
    };
  }, [
    activeTab,
    normalizedProfileQuery,
    user?.postCount,
    filteredPosts.length,
    posts.length,
    hasMorePosts,
    filteredCollections.length,
    collections.length,
    likedLoading,
    likedFailed,
    likedCursor,
    filteredLikedPosts.length,
    likedPosts.length,
  ]);

  if (loading) {
    return (
      <div className="min-h-screen py-10">
        <div className="mx-auto max-w-4xl space-y-6 px-4">
          <div className="flex items-center gap-4">
            <div className="h-20 w-20 animate-pulse rounded-full bg-[var(--bg-card)]" />
            <div className="space-y-2">
              <div className="h-5 w-40 animate-pulse rounded-sm bg-[var(--bg-card)]" />
              <div className="h-3 w-24 animate-pulse rounded-sm bg-[var(--bg-card)]" />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-40 animate-pulse rounded-xl border border-[var(--border)] bg-[var(--bg-card)]"
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (privateProfile) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="w-full max-w-sm rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-8 text-center">
          <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border border-[var(--border)] bg-[var(--bg-raised)]">
            <AvatarImage
              src={privateProfile.avatarUrl}
              alt={privateProfile.name}
              name={privateProfile.name}
              size={80}
              className="h-full w-full object-cover"
              textClassName="text-2xl font-bold text-[var(--text-secondary)]"
            />
          </div>
          <p className="text-lg font-semibold text-[var(--text-primary)]">{privateProfile.name}</p>
          <p className="mb-5 text-xs text-[var(--text-muted)]">@{privateProfile.username}</p>
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg-raised)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]">
            <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
            Bu profil gizli
          </div>
          <p className="mb-5 text-xs leading-5 text-[var(--text-muted)]">
            Bu kişi notlarını yalnızca kendine açık tutuyor. Profilini herkese açtığında notlarını
            burada görebilirsin.
          </p>
          <Link href="/discover" className="text-xs text-[var(--gold)] hover:underline">
            ← Kişileri keşfet
          </Link>
        </div>
      </div>
    );
  }

  if (notFound || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg-card)]">
            <svg
              className="h-7 w-7 text-[var(--text-muted)]"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
              />
            </svg>
          </div>
          <p className="mb-1 font-medium text-[var(--text-secondary)]">Profil bulunamadı</p>
          <p className="mb-4 text-xs text-[var(--text-muted)]">
            @{username} adında bir kullanıcı yok.
          </p>
          <Link href="/discover" className="text-xs text-[var(--gold)] hover:underline">
            ← Kişileri keşfet
          </Link>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen">
      {/* LAYOUT: Cinematic profile masthead.
          COVER: full-bleed tilted mosaic of the user's own covers, ink veil fading into the page.
          BODY (overlaps cover): avatar ring · giant name + @handle · follow action (right)
                 → bio → big serif stats (Not / Takipçi / Takip / Ort. Puan) → mono chips + dates. */}
      <section className="relative">
        <div aria-hidden className="dn-hero-scope relative h-[220px] overflow-hidden sm:h-[320px]">
          {coverImages.length > 0 ? (
            /* Film reel: two tilted rows of the user's covers. While the masthead passes
               the viewport the rows slide in opposite directions (CSS view timeline,
               transform only); without scroll timelines they simply stand still. */
            <div className="absolute inset-x-[-12%] top-1/2 flex -translate-y-1/2 -rotate-[7deg] flex-col gap-3 sm:gap-4">
              {[0, 1].map((row) => {
                const rowImages = Array.from(
                  { length: 10 },
                  (_, i) => coverImages[(i * 2 + row * 3) % coverImages.length]
                );
                return (
                  <div
                    key={row}
                    className={`dn-reel-row flex gap-3 sm:gap-4 ${row === 1 ? "dn-reel-row-reverse" : ""}`}
                  >
                    {rowImages.map((src, i) => (
                      <div
                        key={`${row}-${i}`}
                        className="relative aspect-[2/3] w-[96px] shrink-0 overflow-hidden rounded-xl border border-white/10 sm:w-[150px]"
                      >
                        <Image
                          src={src}
                          alt=""
                          fill
                          unoptimized
                          sizes="150px"
                          className="object-cover"
                        />
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgb(var(--gold-rgb)/0.22),transparent_60%),radial-gradient(ellipse_at_80%_80%,rgb(var(--accent-2-rgb)/0.14),transparent_60%)]" />
          )}
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(var(--ink-rgb)/0.35)_0%,rgb(var(--ink-rgb)/0.55)_55%,var(--bg-base)_100%)]" />
        </div>

        <div className="relative mx-auto -mt-20 max-w-4xl px-4 pb-8 sm:-mt-24 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--border)] bg-[var(--bg-card)] ring-[6px] ring-[var(--bg-base)] sm:h-28 sm:w-28">
              <AvatarImage
                src={user.avatarUrl}
                alt={user.name}
                name={user.name}
                size={112}
                className="h-full w-full object-cover"
                textClassName="dn-display text-5xl italic text-[var(--gold)]"
              />
            </div>
            {currentUser?.id && currentUser.id !== user.id && (
              <FollowButton
                username={user.username}
                initialIsFollowing={isFollowingProfile}
                onFollowChange={(following) => {
                  setIsFollowingProfile(following);
                  setUser((prev) => (prev ? { ...prev, isFollowing: following } : prev));
                  setFollowerCount((c) => c + (following ? 1 : -1));
                }}
              />
            )}
            {!currentUser?.id && (
              <Link
                href="/login"
                className="inline-flex h-11 items-center rounded-full bg-[var(--gold)] px-5 text-sm font-semibold text-[var(--text-on-accent)] transition duration-300 hover:-translate-y-0.5 hover:bg-[var(--gold-light)] active:scale-95"
              >
                Takip Etmek İçin Giriş Yap
              </Link>
            )}
          </div>

          <h1 className="mt-6 text-[clamp(2.6rem,7vw,4.8rem)] leading-[0.9] font-extrabold tracking-[-0.04em] [text-wrap:balance] text-[var(--text-primary)]">
            <span className="dn-rise-mask">
              <span className="dn-rise block">{user.name}</span>
            </span>
          </h1>
          {/* Handle and focus sit under the name: no kicker line above a heading. */}
          <p className="mt-3 text-[13.5px] font-medium text-[var(--text-secondary)]">
            @{user.username}
            {topCategory && (
              <span className="text-[var(--text-muted)]">
                {" "}
                · En çok {topCategory.toLocaleLowerCase("tr-TR")} notu
              </span>
            )}
          </p>
          {user.bio && (
            <p className="dn-display mt-4 max-w-xl text-xl leading-snug text-[var(--text-secondary)] italic sm:text-2xl sm:leading-8">
              “{user.bio}”
            </p>
          )}

          <div className="mt-8 flex flex-wrap items-end gap-x-8 gap-y-4 border-t border-[var(--border)] pt-6">
            <ProfileStat value={user.postCount} label="Not" />
            <button
              type="button"
              onClick={() => setFollowModal("followers")}
              className="cursor-pointer text-left transition-opacity duration-200 hover:opacity-70"
            >
              <ProfileStat value={followerCount} label="Takipçi" />
            </button>
            <button
              type="button"
              onClick={() => setFollowModal("following")}
              className="cursor-pointer text-left transition-opacity duration-200 hover:opacity-70"
            >
              <ProfileStat value={user.followingCount} label="Takip" />
            </button>
            {user.avgRating > 0 && (
              <ProfileStat value={formatRating(user.avgRating)} label="Ort. Puan" accent />
            )}
            <div className="ml-auto flex flex-col gap-1 text-right text-[12.5px] font-medium text-[var(--text-muted)]">
              <span suppressHydrationWarning>Katıldı · {joinedDate}</span>
              {user.lastNoteAt && (
                <span suppressHydrationWarning title={formatFullDateTime(user.lastNoteAt)}>
                  Son not · {formatRelativeTime(user.lastNoteAt).toLocaleLowerCase("tr-TR")}
                </span>
              )}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-[var(--border)] px-3 py-1 text-[12.5px] font-medium text-[var(--text-muted)]">
              {user.postCount} Herkese Açık Not
            </span>
            <span className="rounded-full border border-[var(--border)] px-3 py-1 text-[12.5px] font-medium text-[var(--text-muted)]">
              {collections.length} Koleksiyon
            </span>
            {currentUser?.id && currentUser.id !== user.id && isFollowingProfile && (
              <span className="rounded-full bg-accent/12 px-3 py-1 text-[12.5px] font-medium text-[var(--gold)]">
                Takip Ediyorsun
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Followers / Following modal */}
      {followModal && (
        <FollowListModal
          username={username}
          type={followModal}
          onClose={() => setFollowModal(null)}
          onUserFollowChange={({ username: targetUsername, isFollowing }) => {
            if (targetUsername === user.username) {
              setIsFollowingProfile(isFollowing);
              setUser((prev) => (prev ? { ...prev, isFollowing } : prev));
              setFollowerCount((count) => count + (isFollowing ? 1 : -1));
            } else if (currentUser?.id && currentUser.id === user.id) {
              // Following or unfollowing from your own lists changes your "Takip" count.
              setUser((prev) =>
                prev
                  ? {
                      ...prev,
                      followingCount: Math.max(0, prev.followingCount + (isFollowing ? 1 : -1)),
                    }
                  : prev
              );
            }
          }}
        />
      )}

      {/* Tabs */}
      <div className="mx-auto max-w-4xl px-4 pb-10 sm:px-6">
        {/* ── Tab bar ── */}
        <div
          role="tablist"
          aria-label="Profil bölümleri"
          className="mb-6 inline-flex rounded-full border border-[var(--border)] bg-[var(--bg-card)] p-1"
        >
          {[
            { key: "posts" as const, label: "Notlar" },
            { key: "collections" as const, label: "Koleksiyonlar" },
            { key: "liked" as const, label: "Beğenilenler" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`cursor-pointer rounded-full px-4 py-2 text-sm font-medium transition-colors duration-200 ${
                activeTab === tab.key
                  ? "bg-accent text-[var(--text-on-accent)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[12.5px] font-semibold text-[var(--text-muted)]">{tabMeta.label}</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">{tabMeta.count}</p>
            <div className="relative mt-3 w-full sm:hidden">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={tabMeta.placeholder}
                aria-label={tabMeta.placeholder}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-4 py-2.5 text-[16px] text-[var(--text-primary)] transition-colors placeholder:text-[var(--text-muted)] focus:border-[var(--gold)] focus:outline-hidden"
              />
            </div>
          </div>
          <div className="relative hidden w-full sm:block sm:max-w-xs">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tabMeta.placeholder}
              aria-label={tabMeta.placeholder}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-4 py-2.5 text-[16px] text-[var(--text-primary)] transition-colors placeholder:text-[var(--text-muted)] focus:border-[var(--gold)] focus:outline-hidden sm:text-sm"
            />
          </div>
        </div>

        {activeTab === "posts" ? (
          posts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--bg-card)] px-6 py-16 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/10">
                <svg
                  className="h-5 w-5 text-[var(--gold)]"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z"
                  />
                </svg>
              </div>
              <p className="text-sm font-medium text-[var(--text-secondary)]">Henüz not yok</p>
              <p className="mx-auto mt-1 max-w-xs text-xs text-[var(--text-muted)]">
                Bu kişi henüz herkese açık bir not paylaşmamış.
              </p>
            </div>
          ) : filteredPosts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--bg-card)] px-6 py-12 text-center">
              <p className="text-sm text-[var(--text-muted)]">
                {hasMorePosts
                  ? "Yüklenen notlarda aramana uyan not yok. Daha fazla not yükleyip tekrar bakabilirsin."
                  : "Aramana uyan not yok."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {filteredPosts.map((post, index) => (
                <Link
                  key={post.id}
                  href={`/posts/${post.id}`}
                  className={`group dn-reveal block rounded-xl focus-visible:ring-2 focus-visible:ring-[var(--gold)]/50 focus-visible:outline-none ${index % 2 === 1 ? "dn-reveal-late" : ""}`}
                >
                  <article
                    className={`relative flex h-full flex-row overflow-hidden rounded-xl border bg-[var(--bg-card)] transition-[transform,border-color,box-shadow] duration-500 ease-out-expo hover:-translate-y-1 hover:border-accent/30 hover:shadow-[var(--shadow-card)] ${post.isPinned ? "border-accent/20" : "border-[var(--border)]"}`}
                  >
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-px origin-left scale-x-0 bg-gradient-to-r from-transparent via-[var(--gold)] to-transparent transition-transform duration-700 ease-out-expo group-hover:scale-x-100"
                    />
                    {/* Cover */}
                    <div className="relative w-[36%] shrink-0" style={{ minHeight: "160px" }}>
                      <ResilientImage
                        src={getPostImageSrc(post.image, post.category)}
                        alt={formatDisplayTitle(post.title)}
                        fill
                        variant="wide"
                        sizes="200px"
                        className="object-cover transition-transform duration-[1200ms] ease-out-expo group-hover:scale-[1.06]"
                      />
                      <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[var(--image-edge-fade)] to-transparent sm:inset-y-0 sm:right-0 sm:left-auto sm:h-auto sm:w-8 sm:bg-gradient-to-l" />
                    </div>

                    {/* Content */}
                    <div className="flex min-w-0 flex-1 flex-col justify-between p-4">
                      <div>
                        <div className="mb-2 flex flex-wrap items-center gap-1.5">
                          <span className="rounded-full border border-accent/30 px-2 py-0.5 text-[11.5px] font-semibold text-accent">
                            {getCategoryLabel(post.category)}
                          </span>
                          {post.isPinned && (
                            <span className="flex shrink-0 items-center gap-1 rounded-xs border border-accent/25 bg-accent/8 px-1.5 py-0.5 text-[11px] font-semibold text-accent">
                              <PushPin size={9} weight="fill" /> Sabit
                            </span>
                          )}
                          {post.status && <StatusBadge status={post.status} tone="surface" />}
                        </div>
                        <h2 className="mb-1 line-clamp-2 text-sm leading-snug font-bold text-[var(--text-primary)] transition-colors duration-200 group-hover:text-accent">
                          {formatDisplayTitle(post.title)}
                        </h2>
                        {post.creator && (
                          <p className="mb-1.5 text-xs text-[var(--text-muted)]">
                            {formatDisplayTitle(post.creator)}
                          </p>
                        )}
                        {post.tags && post.tags.length > 0 && (
                          <div className="mb-1.5 flex flex-wrap gap-1">
                            {(post.tags as Tag[]).slice(0, 2).map((tag) => (
                              <TagBadge key={tag.id} tag={tag} />
                            ))}
                            {post.tags.length > 2 && (
                              <span className="self-center text-[12px] text-[var(--text-muted)]">
                                +{post.tags.length - 2}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="mt-3 flex items-center justify-between border-t border-[var(--border)] pt-2.5">
                        <StarRating rating={post.rating} size={11} />
                        <span className="text-[12px] text-[var(--text-muted)]">{formatNoteDate(post.date)}</span>
                      </div>
                    </div>
                  </article>
                </Link>
              ))}
            </div>
          )
        ) : null}

        {activeTab === "posts" && (hasMorePosts || morePostsFailed) && (
          <div className="mt-6 flex flex-col items-center gap-2">
            {hasMorePosts && (
              <button
                type="button"
                onClick={() => void loadMorePosts()}
                disabled={loadingMorePosts}
                aria-busy={loadingMorePosts}
                className="cursor-pointer rounded-full border border-[var(--border)] bg-[var(--bg-card)] px-5 py-2.5 text-sm font-medium text-[var(--text-secondary)] transition-colors duration-200 hover:border-[var(--text-muted)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)] focus-visible:outline-solid disabled:cursor-wait disabled:opacity-60"
              >
                {loadingMorePosts
                  ? "Yükleniyor…"
                  : `Daha Fazla Not (${(user.postCount - posts.length).toLocaleString("tr-TR")})`}
              </button>
            )}
            {morePostsFailed && (
              <p className="text-[12.5px] text-[var(--text-muted)]">
                Notların devamı yüklenemedi. Sayfayı yenileyip tekrar dene.
              </p>
            )}
          </div>
        )}

        {activeTab === "posts" ? null : activeTab === "collections" ? (
          collections.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--bg-card)] px-6 py-16 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/10">
                <svg
                  className="h-5 w-5 text-[var(--gold)]"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                  />
                </svg>
              </div>
              <p className="text-sm font-medium text-[var(--text-secondary)]">
                Henüz koleksiyon yok
              </p>
              <p className="mx-auto mt-1 max-w-xs text-xs text-[var(--text-muted)]">
                Bu kişi henüz koleksiyon oluşturmamış.
              </p>
            </div>
          ) : filteredCollections.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--bg-card)] px-6 py-12 text-center">
              <p className="text-sm text-[var(--text-muted)]">Aramana uyan koleksiyon yok.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {filteredCollections.map((collection) => (
                <CollectionCard
                  key={collection.id}
                  collection={collection}
                  href={`/collections/${collection.id}`}
                />
              ))}
            </div>
          )
        ) : /* ── Beğenilenler tab ── */ likedLoading ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-40 animate-pulse rounded-xl border border-[var(--border)] bg-[var(--bg-card)]"
              />
            ))}
          </div>
        ) : likedFailed ? (
          <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--bg-card)] px-6 py-12 text-center">
            <p className="text-sm text-[var(--text-muted)]">Beğenilen notlar yüklenemedi.</p>
            <button
              type="button"
              onClick={retryLiked}
              className="mt-4 cursor-pointer rounded-full border border-[var(--border)] bg-[var(--bg-card)] px-5 py-2.5 text-sm font-medium text-[var(--text-secondary)] transition-colors duration-200 hover:border-[var(--text-muted)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)] focus-visible:outline-solid"
            >
              Tekrar Dene
            </button>
          </div>
        ) : likedPosts.length === 0 ? (
          <div className="py-16 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg-card)]">
              <svg
                className="h-5 w-5 text-[var(--text-muted)]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                />
              </svg>
            </div>
            <p className="text-sm text-[var(--text-muted)]">Henüz beğendiği bir not yok.</p>
          </div>
        ) : filteredLikedPosts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--bg-card)] px-6 py-12 text-center">
            <p className="text-sm text-[var(--text-muted)]">
              {likedCursor
                ? "Yüklenen notlarda aramana uyan not yok. Daha fazla not yükleyip tekrar bakabilirsin."
                : "Aramana uyan not yok."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {filteredLikedPosts.map((post, index) => (
              /* Stretched link: the whole card opens the note, the author chip stays its own
                 link (a link inside a link was invalid HTML and broke hydration). */
              <div
                key={post.id}
                className={`group dn-reveal relative block ${index % 2 === 1 ? "dn-reveal-late" : ""}`}
              >
                <article className="flex h-full flex-row overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg-card)] transition-[transform,border-color,box-shadow] duration-500 ease-out-expo hover:-translate-y-1 hover:border-accent/30 hover:shadow-[var(--shadow-card)]">
                  {/* Cover */}
                  <div className="relative w-[36%] shrink-0" style={{ minHeight: "160px" }}>
                    <ResilientImage
                      src={getPostImageSrc(post.image, post.category)}
                      alt={formatDisplayTitle(post.title)}
                      fill
                      variant="wide"
                      sizes="200px"
                      className="object-cover transition-transform duration-[1200ms] ease-out-expo group-hover:scale-[1.06]"
                    />
                    <div className="absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[var(--image-edge-fade)] to-transparent" />
                  </div>

                  {/* Content */}
                  <div className="flex min-w-0 flex-1 flex-col justify-between p-4">
                    <div>
                      <div className="mb-2 flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full border border-accent/30 px-2 py-0.5 text-[11.5px] font-semibold text-accent">
                          {getCategoryLabel(post.category)}
                        </span>
                        {post.status && <StatusBadge status={post.status} tone="surface" />}
                        {/* Beğenilen postun sahibini göster */}
                        {post.user && (
                          <Link
                            href={`/profile/${post.user.username}`}
                            className="relative z-10 ml-auto flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--bg-raised)] px-2 py-0.5 text-[12px] text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
                          >
                            <AvatarImage
                              src={post.user.avatarUrl}
                              alt={post.user.name}
                              name={post.user.name}
                              size={14}
                              className="rounded-full"
                              textClassName="text-[6px]"
                            />
                            <span>{post.user.name}</span>
                          </Link>
                        )}
                      </div>
                      <h2 className="mb-1 line-clamp-2 text-sm leading-snug font-bold text-[var(--text-primary)] transition-colors duration-200 group-hover:text-accent">
                        <Link
                          href={`/posts/${post.id}`}
                          className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-hidden focus-visible:after:ring-2 focus-visible:after:ring-[var(--gold)]"
                        >
                          {formatDisplayTitle(post.title)}
                        </Link>
                      </h2>
                      {post.creator && (
                        <p className="mb-1.5 text-xs text-[var(--text-muted)]">
                          {formatDisplayTitle(post.creator)}
                        </p>
                      )}
                      {post.tags && post.tags.length > 0 && (
                        <div className="mb-1.5 flex flex-wrap gap-1">
                          {(post.tags as Tag[]).slice(0, 2).map((tag) => (
                            <TagBadge key={tag.id} tag={tag} />
                          ))}
                          {post.tags.length > 2 && (
                            <span className="self-center text-[12px] text-[var(--text-muted)]">
                              +{post.tags.length - 2}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-[var(--border)] pt-2.5">
                      <StarRating rating={post.rating} size={11} />
                      <span className="text-[12px] text-[var(--text-muted)]">{formatNoteDate(post.date)}</span>
                    </div>
                  </div>
                </article>
              </div>
            ))}
          </div>
        )}

        {activeTab === "liked" && !likedLoading && !likedFailed && likedCursor && (
          <div className="mt-6 flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => void loadMoreLiked()}
              disabled={loadingMoreLiked}
              aria-busy={loadingMoreLiked}
              className="cursor-pointer rounded-full border border-[var(--border)] bg-[var(--bg-card)] px-5 py-2.5 text-sm font-medium text-[var(--text-secondary)] transition-colors duration-200 hover:border-[var(--text-muted)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)] focus-visible:outline-solid disabled:cursor-wait disabled:opacity-60"
            >
              {loadingMoreLiked
                ? "Yükleniyor…"
                : moreLikedFailed
                  ? "Tekrar Dene"
                  : "Daha Fazla Yükle"}
            </button>
            {moreLikedFailed && (
              <p className="text-[12.5px] text-[var(--text-muted)]">
                Beğenilen notların devamı yüklenemedi.
              </p>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

function ProfileStat({
  value,
  label,
  accent = false,
}: {
  value: number | string;
  label: string;
  accent?: boolean;
}) {
  return (
    <span className="flex flex-col">
      <span
        className={`dn-display text-[40px] leading-none tracking-[-0.02em] italic sm:text-5xl sm:leading-none ${
          accent ? "text-[var(--gold)]" : "text-[var(--text-primary)]"
        }`}
      >
        {value}
      </span>
      <span className="mt-1 text-[12px] font-medium text-[var(--text-muted)]">{label}</span>
    </span>
  );
}

/** In-page search over a note card: title, creator, category and tags, Turkish-folded. */
function postMatchesProfileQuery(post: Post, foldedQuery: string) {
  if (!foldedQuery) return true;
  return (
    foldSearchText(post.title).includes(foldedQuery) ||
    foldSearchText(post.creator).includes(foldedQuery) ||
    foldSearchText(post.category).includes(foldedQuery) ||
    foldSearchText(getCategoryLabel(post.category)).includes(foldedQuery) ||
    (post.tags?.some((tag) => foldSearchText(tag.name).includes(foldedQuery)) ?? false)
  );
}
