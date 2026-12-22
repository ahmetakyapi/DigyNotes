"use client";
import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { Post } from "@/types";
import { NoteRowCard } from "@/components/NoteRowCard";
import { TravelMapView } from "@/components/TravelMapView";
import {
  SortFilterBar,
  SortFilterState,
  applySortFilter,
  createSortFilterState,
  hasActiveSortFilters,
  matchesAdvancedFilters,
} from "@/components/SortFilterBar";
import toast from "react-hot-toast";
import {
  ArrowLeftIcon,
  FolderOpenIcon,
  MagnifyingGlassIcon,
  WarningCircleIcon,
  XIcon,
} from "@phosphor-icons/react";
import {
  FIXED_CATEGORIES,
  getCategoryLabel,
  isTravelCategory,
  normalizeCategory,
} from "@/lib/categories";
import { foldSearchText } from "@/lib/text";
import { PageHeader, Em } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";

/** Two-digit nav-order index for fixed categories ("01" movies … "06" other), "00" otherwise. */
function getCategoryIndex(category: string) {
  const position = (FIXED_CATEGORIES as readonly string[]).indexOf(category);
  return position === -1 ? "00" : String(position + 1).padStart(2, "0");
}

export default function CategoryPageClient({ params }: { params: { id: string } }) {
  const categoryName = normalizeCategory(decodeURIComponent(params.id));
  const categoryLabel = getCategoryLabel(categoryName);
  const travelCategory = isTravelCategory(categoryName);
  const categoryIndex = getCategoryIndex(categoryName);

  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"cards" | "map">(travelCategory ? "map" : "cards");
  const defaultSortFilter = useMemo(() => createSortFilterState(), []);
  const [sortFilter, setSortFilter] = useState<SortFilterState>(defaultSortFilter);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setLoadError(false);
      try {
        const res = await fetch(`/api/posts?category=${encodeURIComponent(categoryName)}`);
        if (!res.ok) {
          throw new Error(`API ${res.status}`);
        }
        const postsData = await res.json();
        setPosts(Array.isArray(postsData) ? postsData : []);
      } catch {
        setPosts([]);
        setLoadError(true);
        toast.error("Veriler yüklenemedi");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [categoryName, reloadKey]);

  const filtered = useMemo(() => {
    const q = foldSearchText(searchQuery.trim());
    const searched = q
      ? posts.filter(
          (p) => foldSearchText(p.title).includes(q) || foldSearchText(p.creator).includes(q)
        )
      : posts;
    return applySortFilter(
      searched.filter((post) => matchesAdvancedFilters(post, sortFilter)),
      sortFilter,
      { pinnedFirst: true }
    );
  }, [posts, searchQuery, sortFilter]);

  const mappedPosts = useMemo(
    () =>
      filtered.filter(
        (post) =>
          typeof post.lat === "number" &&
          Number.isFinite(post.lat) &&
          typeof post.lng === "number" &&
          Number.isFinite(post.lng)
      ),
    [filtered]
  );

  useEffect(() => {
    if (!travelCategory) {
      setViewMode("cards");
      return;
    }
    if (mappedPosts.length === 0 && viewMode === "map") {
      setViewMode("cards");
    }
  }, [travelCategory, mappedPosts.length, viewMode]);

  const availableStatuses = useMemo(
    () =>
      Array.from(
        new Set(
          posts
            .map((post) => post.status)
            .filter(
              (status): status is string => typeof status === "string" && status.trim() !== ""
            )
        )
      ).sort((a, b) => a.localeCompare(b, "tr")),
    [posts]
  );

  const ratedPosts = posts.filter((p) => p.rating);
  const averageRating =
    ratedPosts.length > 0
      ? (posts.reduce((sum, p) => sum + (p.rating || 0), 0) / ratedPosts.length)
          .toFixed(1)
          .replace(".", ",")
      : null;

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex items-center gap-2">
          <div className="h-3 w-12 animate-pulse rounded-sm bg-[var(--border)]" />
          <div className="h-3 w-2 animate-pulse rounded-sm bg-[var(--border)]" />
          <div className="h-3 w-20 animate-pulse rounded-sm bg-[var(--border)]" />
        </div>
        <div className="mb-2 h-7 w-40 animate-pulse rounded-lg bg-[var(--border)]" />
        <div className="mb-8 h-3 w-16 animate-pulse rounded-sm bg-[var(--border)]" />
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-[230px] animate-pulse rounded-[24px] border border-[var(--border)] bg-[var(--bg-card)]"
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <PageHeader
        index={categoryIndex}
        eyebrow="Kategori"
        title={
          <>
            <Em>{categoryLabel}</Em> Notların
          </>
        }
        description={`${categoryLabel} kategorisindeki tüm notların burada. Ara, sırala ya da filtrele.`}
        stats={
          loadError
            ? undefined
            : [
                { value: posts.length, label: "Not" },
                ...(travelCategory ? [{ value: mappedPosts.length, label: "Konum" }] : []),
                ...(averageRating ? [{ value: averageRating, label: "Ort. Puan" }] : []),
              ]
        }
        actions={
          <Link
            href="/notes"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border)] px-4 text-xs font-medium text-[var(--text-secondary)] transition-colors duration-200 hover:border-[var(--text-faint)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeftIcon size={12} weight="bold" />
            Notlar
          </Link>
        }
      />

      {/* ── Arama + Sıralama satırı ── */}
      {/* LAYOUT: Toolbar row — search pill, sort/filter bar, and (travel only) cards/map segmented pill. */}
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <div className="relative max-w-xs flex-1">
          <MagnifyingGlassIcon
            size={13}
            weight="bold"
            className="absolute top-1/2 left-3.5 -translate-y-1/2 text-[var(--text-muted)]"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`${categoryLabel} içinde ara...`}
            className="h-9 w-full rounded-full border border-[var(--border)] bg-[var(--bg-card)] pr-8 pl-9 text-[16px] text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-hidden transition focus:border-accent/40 focus:ring-1 focus:ring-accent/10 sm:text-xs"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Aramayı temizle"
              onClick={() => setSearchQuery("")}
              className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[var(--text-muted)] transition-colors hover:text-[var(--text-secondary)]"
            >
              <XIcon size={10} />
            </button>
          )}
        </div>
        <SortFilterBar
          value={sortFilter}
          onChange={setSortFilter}
          totalCount={posts.length}
          filteredCount={filtered.length}
          availableStatuses={availableStatuses}
          defaultValue={defaultSortFilter}
        />
        {travelCategory && (
          <div className="ml-auto inline-flex rounded-full border border-[var(--border)] bg-[var(--bg-card)] p-1">
            <button
              type="button"
              onClick={() => setViewMode("cards")}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors duration-200 ${
                viewMode === "cards"
                  ? "bg-[var(--gold)] text-[var(--text-on-accent)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Kartlar
            </button>
            <button
              type="button"
              onClick={() => setViewMode("map")}
              disabled={mappedPosts.length === 0}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-40 ${
                viewMode === "map"
                  ? "bg-[var(--gold)] text-[var(--text-on-accent)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Harita
            </button>
          </div>
        )}
      </div>

      {/* ── İçerik ── */}
      {loadError ? (
        <EmptyState
          icon={<WarningCircleIcon size={22} weight="duotone" />}
          title={
            <>
              Notlar <Em>Yüklenemedi</Em>
            </>
          }
          description="Bağlantını kontrol edip tekrar dene."
          primary={{ label: "Tekrar Dene", onClick: () => setReloadKey((key) => key + 1) }}
        />
      ) : filtered.length === 0 ? (
        searchQuery || hasActiveSortFilters(sortFilter, defaultSortFilter) ? (
          <EmptyState
            compact
            icon={<MagnifyingGlassIcon size={22} weight="duotone" />}
            title={
              <>
                Sonuç <Em>Bulunamadı</Em>
              </>
            }
            description="Başka bir kelime dene ya da filtreleri temizleyip tüm notlarını gör."
            primary={{
              label: "Filtreleri Temizle",
              onClick: () => {
                setSearchQuery("");
                setSortFilter(defaultSortFilter);
              },
            }}
          />
        ) : (
          <EmptyState
            icon={<FolderOpenIcon size={22} weight="duotone" />}
            title={
              <>
                Henüz <Em>{categoryLabel}</Em> Notun Yok
              </>
            }
            description="Bu kategoride henüz notun yok. İlk notunu ekleyerek başla."
            primary={{ label: "İlk Notu Ekle", href: "/new-post" }}
          />
        )
      ) : travelCategory && viewMode === "map" ? (
        <TravelMapView posts={mappedPosts} />
      ) : (
        /* LAYOUT: 1 / 2 column list of horizontal cards (poster left), staggered entrance. */
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((post, index) => (
            <NoteRowCard
              key={post.id}
              post={post}
              index={index}
              showCategory={false}
              priority={index < 2}
            />
          ))}
        </div>
      )}
    </div>
  );
}
