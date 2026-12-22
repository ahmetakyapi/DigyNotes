"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeftIcon, HashIcon, NotebookIcon } from "@phosphor-icons/react";
import { Post } from "@/types";
import { NoteTile, NoteTileSkeleton } from "@/components/NoteTile";
import { PageHeader, Em } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";

type SortOption = "newest" | "oldest" | "rating";

/** Same page size as page.tsx: the tag page lists at most this many notes. */
const TAG_PAGE_LIMIT = 50;

export default function TagPageClient({
  params,
  initialPosts,
  initialTotal,
}: {
  params: { name: string };
  /** First page (newest) read on the server, so the notes are in the HTML. */
  initialPosts?: Post[];
  /** Every public note with this tag, counted on the server (sorting doesn't change it). */
  initialTotal?: number | null;
}) {
  const tagName = decodeURIComponent(params.name);
  const [posts, setPosts] = useState<Post[]>(initialPosts ?? []);
  const [loading, setLoading] = useState(!initialPosts);
  const [sort, setSort] = useState<SortOption>("newest");
  // Server-rendered cards show at once; cards mounted later (sort change) stagger in.
  // The server copy covers the default sort; fetch only when the sort changes.
  const skipSeededFetch = useRef(Boolean(initialPosts));

  useEffect(() => {
    if (skipSeededFetch.current && sort === "newest") return;
    skipSeededFetch.current = false;
    // A newer sort replaces this request; its late response must not overwrite the list
    let cancelled = false;
    setLoading(true);
    fetch(
      `/api/public/posts?tag=${encodeURIComponent(tagName)}&sort=${sort}&limit=${TAG_PAGE_LIMIT}`
    )
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        setPosts(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tagName, sort]);

  // The list stops at 50, so without the server total a full list reads "50+".
  const totalLabel =
    initialTotal ?? (posts.length < TAG_PAGE_LIMIT ? posts.length : `${TAG_PAGE_LIMIT}+`);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <PageHeader
        index="13"
        eyebrow="Etiket"
        title={
          <>
            <span className="text-[var(--gold)]">#</span>
            <Em>{tagName}</Em>
          </>
        }
        description="Bu etiketi kullanan herkese açık notlar."
        stats={loading ? undefined : [{ value: totalLabel, label: "Herkese Açık Not" }]}
        actions={
          <>
            <Link
              href="/discover"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border)] px-4 text-xs font-medium text-[var(--text-secondary)] transition-colors duration-200 hover:border-[var(--text-faint)] hover:text-[var(--text-primary)]"
            >
              <ArrowLeftIcon size={12} weight="bold" />
              Keşfet
            </Link>
            <Link
              href="/notes"
              className="hidden h-9 items-center justify-center gap-2 rounded-full border border-[var(--border)] px-4 text-xs font-medium text-[var(--text-secondary)] transition-colors duration-200 hover:border-[var(--text-faint)] hover:text-[var(--text-primary)] sm:inline-flex"
            >
              <NotebookIcon size={15} weight="bold" aria-hidden />
              Notlar
            </Link>
          </>
        }
      />

      {/* LAYOUT: Sort pill aligned right above the grid. */}
      <div className="mb-6 flex items-center justify-between gap-3">
        <p className="text-[12.5px] font-medium text-[var(--text-muted)]">Sıralama</p>
        <select
          aria-label="Sıralama"
          value={sort}
          onChange={(e) => setSort(e.target.value as SortOption)}
          className="h-9 cursor-pointer rounded-full border border-[var(--border)] bg-[var(--bg-card)] px-4 text-[16px] text-[var(--text-primary)] outline-hidden transition-colors duration-200 focus:border-accent/50 sm:text-xs"
        >
          <option value="newest">En Yeni</option>
          <option value="oldest">En Eski</option>
          <option value="rating">Puana Göre</option>
        </select>
      </div>

      {/* İçerik */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <NoteTileSkeleton key={i} />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <EmptyState
          icon={<HashIcon size={22} weight="duotone" />}
          title={
            <>
              Bu Etiketle Henüz <Em>Not</Em> Yok
            </>
          }
          description="Bu etiketi kullanan herkese açık bir not yok. İlk notu sen yazabilirsin."
          primary={{ label: "Not Yaz", href: "/new-post" }}
          secondary={{ label: "Keşfet", href: "/discover" }}
        />
      ) : (
        /* LAYOUT: 1 / 2 / 3 column grid with staggered entrance. */
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post, i) => (
            <div
              key={post.id}
              className={`dn-reveal h-full ${["", "dn-reveal-late", "dn-reveal-later"][i % 3]}`}
            >
              <NoteTile post={post} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
