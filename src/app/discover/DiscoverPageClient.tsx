"use client";
import { ViewTransition, useState, useEffect, useCallback, useRef, useMemo } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  CaretLeftIcon,
  CaretRightIcon,
  MagnifyingGlassIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react";
import UserCard from "@/components/UserCard";
import StarRating from "@/components/StarRating";
import { ResilientImage } from "@/components/ResilientImage";
import { StatusBadge } from "@/components/StatusBadge";
import { getCategoryLabel } from "@/lib/categories";
import { formatRating } from "@/lib/number-format";
import { formatDisplayTitle } from "@/lib/display-text";
import { getPostImageSrc } from "@/lib/post-image";
import { noteCoverTransitionName } from "@/lib/view-transitions";
import type { Post } from "@/types";
import { PageHeader, Em } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { useIsHydrating } from "@/hooks/useIsHydrating";

const EASE = [0.16, 1, 0.3, 1] as const;
/** = `take` in searchPublicUsers (not imported: that module pulls in Prisma). */
const USER_RESULT_CAP = 30;

export interface PublicUser {
  id: string;
  name: string;
  username: string | null;
  bio: string | null;
  avatarUrl: string | null;
  lastNoteAt: string | null;
  postCount: number;
}

export default function DiscoverPageClient({
  initialUsers,
  initialTrending,
  initialTotal,
}: {
  /** Server-read first state (page.tsx): profiles and top-rated notes are in the HTML. */
  readonly initialUsers?: PublicUser[];
  readonly initialTrending?: Post[];
  /** Every public profile, counted on the server; the list itself stops at 30. */
  readonly initialTotal?: number | null;
}) {
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<PublicUser[]>(initialUsers ?? []);
  const [trendingPosts, setTrendingPosts] = useState<Post[]>(initialTrending ?? []);
  const [loading, setLoading] = useState(!initialUsers);
  const [currentPage, setCurrentPage] = useState(1);
  const reduce = useReducedMotion();
  // Server-rendered cards show at once; cards mounted later (search, paging) stagger in.
  const hydrating = useIsHydrating();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestIdRef = useRef(0);
  const USERS_PER_PAGE = 6;

  const fetchUsers = useCallback(async (q: string) => {
    // Only the newest search may write: a slower earlier query must not overwrite it
    const id = ++requestIdRef.current;
    setLoading(true);
    try {
      const url = q.trim() ? `/api/users/search?q=${encodeURIComponent(q)}` : "/api/users/search";
      const res = await fetch(url);
      const data = res.ok ? await res.json() : null;
      if (id !== requestIdRef.current) return;
      setUsers(Array.isArray(data) ? data : []);
    } catch {
      if (id === requestIdRef.current) setUsers([]);
    } finally {
      if (id === requestIdRef.current) setLoading(false);
    }
  }, []);

  useEffect(
    () => () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    },
    []
  );

  const seeded = Boolean(initialUsers);
  useEffect(() => {
    if (seeded) return;
    fetchUsers("");
    // Trending postları da çek
    fetch("/api/public/posts?sort=rating&limit=6&paginate=0")
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setTrendingPosts(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, [fetchUsers, seeded]);

  const handleSearch = (val: string) => {
    setQuery(val);
    setCurrentPage(1);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchUsers(val), 400);
  };

  const totalPages = Math.ceil(users.length / USERS_PER_PAGE);
  const paginatedUsers = useMemo(
    () => users.slice((currentPage - 1) * USERS_PER_PAGE, currentPage * USERS_PER_PAGE),
    [users, currentPage]
  );

  const showTrending = trendingPosts.length > 0 && !query.trim();
  // Only the server total: the loaded list is capped at 30 (ERR-DATA-013).
  const headerStats =
    !query.trim() && initialTotal != null ? [{ value: initialTotal, label: "Profil" }] : undefined;

  return (
    <main className="min-h-screen pt-8 pb-12 sm:pt-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* LAYOUT: Editorial masthead (index 09) → pill search → user grid + pagination → popular notes grid. */}
        <PageHeader
          index="09"
          eyebrow="Kişiler"
          title={
            <>
              <Em>Keşfet</Em>
            </>
          }
          description="Benzer zevklere sahip kişileri bul ve takip et."
          stats={headerStats}
        />

        <label className="relative mb-6 block w-full sm:max-w-sm">
          <MagnifyingGlassIcon
            size={14}
            weight="bold"
            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[var(--text-muted)]"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="İsim ya da kullanıcı adıyla ara..."
            className="h-11 w-full rounded-full border border-[var(--border)] bg-[var(--bg-card)] pr-4 pl-10 text-[16px] text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-hidden transition-colors duration-200 hover:border-[var(--text-faint)] focus:border-accent/40 focus:ring-1 focus:ring-accent/10 sm:text-sm"
          />
        </label>

        {/* ── Kullanıcılar ── */}
        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="h-40 animate-pulse rounded-[24px] border border-[var(--border)] bg-[var(--bg-card)]"
              />
            ))}
          </div>
        ) : users.length === 0 ? (
          query ? (
            <EmptyState
              compact
              icon={<MagnifyingGlassIcon size={22} weight="duotone" />}
              title={
                <>
                  Kullanıcı <Em>Bulunamadı</Em>
                </>
              }
              description="Farklı bir isim ya da kullanıcı adı deneyebilirsin."
              primary={{ label: "Aramayı Temizle", onClick: () => handleSearch("") }}
            />
          ) : (
            <EmptyState
              icon={<UsersThreeIcon size={22} weight="duotone" />}
              title={
                <>
                  Henüz <Em>Herkese Açık</Em> Profil Yok
                </>
              }
              description="Notlarını herkese açan kişiler olduğunda burada görünecek."
              primary={{ label: "Notlarıma Dön", href: "/notes" }}
            />
          )
        ) : (
          <>
            {/* LAYOUT: 1/2/3-column grid of user cards, staggered entrance per page. */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {paginatedUsers.map((user, i) => (
                <motion.div
                  key={user.id}
                  className="h-full [&>*]:h-full"
                  initial={reduce || hydrating ? false : { opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, ease: EASE, delay: Math.min(i, 8) * 0.05 }}
                >
                  <UserCard user={user} />
                </motion.div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-6 flex items-center justify-center gap-1.5">
                <button
                  type="button"
                  aria-label="Önceki sayfa"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-secondary)] transition-colors duration-200 hover:border-[var(--text-faint)] hover:text-[var(--text-primary)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <CaretLeftIcon size={14} weight="bold" />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <button
                    key={page}
                    type="button"
                    aria-label={`${page}. sayfa`}
                    aria-current={page === currentPage ? "page" : undefined}
                    onClick={() => setCurrentPage(page)}
                    className={`dn-mono flex h-9 min-w-9 cursor-pointer items-center justify-center rounded-full px-3 text-[11px] transition-colors duration-200 active:scale-95 ${
                      page === currentPage
                        ? "bg-accent text-[var(--text-on-accent)]"
                        : "border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--text-faint)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {String(page).padStart(2, "0")}
                  </button>
                ))}
                <button
                  type="button"
                  aria-label="Sonraki sayfa"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-secondary)] transition-colors duration-200 hover:border-[var(--text-faint)] hover:text-[var(--text-primary)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <CaretRightIcon size={14} weight="bold" />
                </button>
              </div>
            )}

            <div className="mt-4 text-center text-[12px] font-medium text-[var(--text-muted)]">
              <span className="text-[var(--text-secondary)]">
                {/* Without a search the server total is exact (same figure as the header);
                    a search is capped, so a full page may hide more. */}
                {!query.trim() && initialTotal != null ? (
                  initialTotal
                ) : (
                  <>
                    {users.length}
                    {users.length >= USER_RESULT_CAP ? "+" : ""}
                  </>
                )}
              </span>{" "}
              profil
              {query.trim() && <span className="text-[var(--text-faint)]"> · arama: {query}</span>}
            </div>
          </>
        )}

        {/* LAYOUT: Section break — the section's own heading, then a hairline to the edge. */}
        {showTrending && (
          <div className="mt-16 mb-6 flex items-center gap-5">
            <h2 className="shrink-0 text-[22px] font-bold tracking-[-0.03em] text-[var(--text-primary)] sm:text-[26px]">
              Popüler <Em>Notlar</Em>
            </h2>
            <div className="h-px flex-1 bg-[var(--border)]" />
          </div>
        )}

        {/* ── Popüler Notlar ── */}
        {showTrending && (
          <section>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {trendingPosts.map((post, i) => {
                const displayTitle = formatDisplayTitle(post.title);
                return (
                  /* Scroll-linked rise (CSS view timeline): columns land one after another. */
                  <div
                    key={post.id}
                    className={`dn-reveal h-full ${i % 3 === 1 ? "dn-reveal-late" : ""} ${i % 3 === 2 ? "dn-reveal-later" : ""}`}
                  >
                    <Link
                      href={`/posts/${post.id}`}
                      className="group relative block h-full overflow-hidden rounded-[24px] border border-[var(--border)] bg-[var(--bg-card)] transition-[transform,border-color,box-shadow] duration-500 ease-out-expo hover:-translate-y-1 hover:border-[var(--text-faint)] hover:shadow-[var(--shadow-card)] focus-visible:ring-2 focus-visible:ring-[var(--gold)]/50 focus-visible:outline-none"
                    >
                      <span
                        aria-hidden
                        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-px origin-left scale-x-0 bg-gradient-to-r from-transparent via-[var(--gold)] to-transparent transition-transform duration-700 ease-out-expo group-hover:scale-x-100"
                      />
                      <ViewTransition name={noteCoverTransitionName(post.id)} share="dn-cover">
                        <div className="relative h-40 overflow-hidden bg-[var(--bg-raised)] sm:h-48">
                          <ResilientImage
                            src={getPostImageSrc(post.image, post.category)}
                            alt={displayTitle}
                            fill
                            className="object-cover transition-transform duration-[1200ms] ease-out-expo group-hover:scale-[1.06]"
                            style={{ objectPosition: post.imagePosition ?? "center" }}
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[rgb(var(--ink-rgb)/0.85)] via-transparent to-transparent" />
                          <div className="absolute top-3 left-3 flex items-center gap-2">
                            <span className="rounded-full border border-[rgb(var(--media-accent-rgb)/0.25)] bg-ink/70 px-2.5 py-1 text-[12px] font-medium text-[var(--media-accent)]">
                              {getCategoryLabel(post.category)}
                            </span>
                            {post.status && <StatusBadge status={post.status} />}
                          </div>
                        </div>
                      </ViewTransition>
                      <div className="p-4">
                        <h3 className="mb-2 line-clamp-1 text-lg font-bold tracking-[-0.02em] text-[var(--text-primary)] transition-colors duration-200 group-hover:text-[var(--gold)]">
                          {displayTitle}
                        </h3>
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2">
                            <StarRating rating={post.rating} size={11} />
                            {post.rating > 0 && (
                              <span className="dn-mono text-[12px] text-[var(--text-muted)]">
                                {formatRating(post.rating)}/5
                              </span>
                            )}
                          </div>
                          {post.user?.username && (
                            <span className="truncate text-[12px] font-medium text-[var(--text-muted)]">
                              @{post.user.username}
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
