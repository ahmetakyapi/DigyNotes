"use client";
import { TILE_GRID, tileSpan } from "@/lib/tile-grid";
import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  CaretDownIcon,
  CaretLeftIcon,
  CaretRightIcon,
  MagnifyingGlassIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react";
import { NoteTile } from "@/components/NoteTile";
import UserCard from "@/components/UserCard";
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
  const [allProfiles, setAllProfiles] = useState(false);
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
            <div
              className={`grid grid-cols-1 gap-4 md:grid-cols-2 ${paginatedUsers.length === 4 ? "xl:grid-cols-4" : "xl:grid-cols-3"}`}
            >
              {paginatedUsers.map((user, i) => (
                <motion.div
                  key={user.id}
                  className={`h-full [&>*]:h-full ${i > 2 && !allProfiles ? "max-md:hidden" : ""}`}
                  initial={reduce || hydrating ? false : { opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, ease: EASE, delay: Math.min(i, 8) * 0.05 }}
                >
                  <UserCard user={user} />
                </motion.div>
              ))}
            </div>

            {/* On a phone three profiles are enough before the notes; the rest is one tap away. */}
            {!allProfiles && paginatedUsers.length > 3 && (
              <button
                type="button"
                onClick={() => setAllProfiles(true)}
                className="mx-auto mt-5 flex h-11 cursor-pointer items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg-card)] px-5 text-[13px] font-semibold text-[var(--text-primary)] md:hidden"
              >
                <CaretDownIcon size={14} weight="bold" aria-hidden />
                Tüm Profilleri Göster
              </button>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div
                className={`mt-6 flex items-center ${allProfiles ? "" : "max-md:hidden"} justify-center gap-1.5`}
              >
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
                    className={`flex h-9 min-w-9 cursor-pointer items-center justify-center rounded-full px-3 text-[13px] font-semibold tabular-nums transition-colors duration-200 active:scale-95 ${
                      page === currentPage
                        ? "bg-accent text-[var(--text-on-accent)]"
                        : "border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--text-faint)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {page}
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

            {/* Only for a search: without one the header already gives the exact total.
                Results are capped, so a full page may hide more. */}
            {query.trim() && (
              <p
                role="status"
                className="mt-4 text-center text-[12.5px] font-medium text-[var(--text-muted)]"
              >
                “{query.trim()}” için {users.length}
                {users.length >= USER_RESULT_CAP ? "+" : ""} profil
              </p>
            )}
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
            <div className={TILE_GRID}>
              {trendingPosts.map((post, i) => (
                /* Scroll-linked rise (CSS view timeline): columns land one after another. */
                <div
                  key={post.id}
                  className={`dn-reveal h-full ${tileSpan(i, trendingPosts.length)} ${["", "dn-reveal-late", "dn-reveal-later"][i % 3]}`}
                >
                  <NoteTile post={post} />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
