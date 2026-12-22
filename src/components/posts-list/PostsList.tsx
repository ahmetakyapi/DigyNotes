"use client";

import { CaretDownIcon } from "@phosphor-icons/react";
import React, { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  createSortFilterState,
  applySortFilter,
  hasActiveSortFilters,
  matchesAdvancedFilters,
  type SortFilterState,
} from "@/components/SortFilterBar";
import type { PostsListProps, PostsViewMode, PostsTab } from "./posts-list-types";
import { POSTS_VIEW_STORAGE_KEY } from "./posts-list-types";
import { matchesQuery, postMatchesTags } from "./posts-list-utils";
import { getCategoryVariants } from "@/lib/categories";
import { motion, useReducedMotion } from "motion/react";
import { NoteRowCard } from "@/components/NoteRowCard";
import { FeaturedCard, PostListCard, PostShelfCard } from "./PostCards";
import { groupPostsByMonth } from "./posts-diary";
import {
  PostsTabSwitcher,
  PostsToolbar,
  CategoryPills,
  ActiveTagFilters,
  SavedPostsGuide,
  PostsEmptyState,
} from "./PostsToolbar";

/* ── URL param builder (extracted to reduce cognitive complexity) ── */

function buildSearchParams(
  base: string,
  current: { q: string; category: string; tags: string[]; tab: PostsTab },
  updates: { q?: string; category?: string; tags?: string[]; tab?: PostsTab }
): string {
  const params = new URLSearchParams(base);
  const q = (updates.q ?? current.q).trim();
  const category = (updates.category ?? current.category).trim();
  const tags = updates.tags ?? current.tags;
  const tab = updates.tab ?? current.tab;

  if (q) params.set("q", q);
  else params.delete("q");
  if (category) params.set("category", category);
  else params.delete("category");
  if (tags.length > 0) params.set("tags", tags.join(","));
  else params.delete("tags");
  // Every non-default tab goes in the URL; otherwise the server re-render after a tab or
  // filter change hands back "notlar" and the sync effect below jumps there.
  if (tab !== "notlar") params.set("tab", tab);
  else params.delete("tab");

  return params.toString();
}

export function PostsList({
  allPosts,
  initialActiveCategory = "",
  initialActiveTab,
  initialActiveTags = [],
  searchQuery = "",
  savedPosts = [],
  draftPosts = [],
  archivedPosts = [],
  notesSummary = null,
  draftsTotal = null,
  archivedTotal = null,
  hasMorePosts = false,
  hasMoreSavedPosts = false,
  hasMoreDrafts = false,
  hasMoreArchived = false,
  isLoadingMorePosts = false,
  isRefreshingPosts = false,
  isLoadingMoreSavedPosts = false,
  isLoadingMoreDrafts = false,
  isLoadingMoreArchived = false,
  onLoadMorePosts,
  onLoadMoreSavedPosts,
  onLoadMoreDrafts,
  onLoadMoreArchived,
}: PostsListProps) {
  const reduceMotion = useReducedMotion();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlQuery = searchQuery || searchParams.get("q") || "";
  const resolvedInitialTab: PostsTab =
    initialActiveTab ??
    (urlQuery.trim() === "" && allPosts.length === 0 && savedPosts.length > 0
      ? "kaydedilenler"
      : "notlar");
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const defaultSortFilter = useMemo(() => createSortFilterState(), []);

  const [sortFilter, setSortFilter] = useState<SortFilterState>(defaultSortFilter);
  const [localQuery, setLocalQuery] = useState(urlQuery);
  const [activeCategory, setActiveCategory] = useState(initialActiveCategory);
  const [activeTags, setActiveTags] = useState<string[]>(initialActiveTags);
  const [viewMode, setViewMode] = useState<PostsViewMode>("grid");
  const [activeTab, setActiveTab] = useState<PostsTab>(resolvedInitialTab);
  const [advancedOpen, setAdvancedOpen] = useState(false);

  /* ── URL sync ── */

  const updateNotesUrl = useCallback(
    (updates: { category?: string; q?: string; tab?: PostsTab; tags?: string[] }) => {
      const qs = buildSearchParams(
        searchParams.toString(),
        { q: localQuery, category: activeCategory, tags: activeTags, tab: activeTab },
        updates
      );
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [searchParams, localQuery, activeCategory, activeTags, activeTab, router, pathname]
  );

  const toggleTag = (name: string) => {
    const nextTags = activeTags.includes(name)
      ? activeTags.filter((t) => t !== name)
      : [...activeTags, name];
    setActiveTags(nextTags);
    updateNotesUrl({ tags: nextTags });
  };

  /* ── Sync from external props ── */

  useEffect(() => setLocalQuery(urlQuery), [urlQuery]);
  useEffect(() => setActiveCategory(initialActiveCategory), [initialActiveCategory]);
  useEffect(() => setActiveTags(initialActiveTags), [initialActiveTags]);
  useEffect(() => setActiveTab(resolvedInitialTab), [resolvedInitialTab]);

  /* ── Persist view mode ── */

  useEffect(() => {
    const saved = globalThis.localStorage?.getItem(POSTS_VIEW_STORAGE_KEY) ?? null;
    if (saved === "grid" || saved === "shelf" || saved === "list") setViewMode(saved);
  }, []);

  useEffect(() => {
    globalThis.localStorage?.setItem(POSTS_VIEW_STORAGE_KEY, viewMode);
  }, [viewMode]);

  /* ── Derived data ── */

  const visiblePosts =
    activeTab === "kaydedilenler"
      ? savedPosts
      : activeTab === "taslaklar"
        ? draftPosts
        : activeTab === "arsiv"
          ? archivedPosts
          : allPosts;
  const paging: Record<
    PostsTab,
    { hasMore: boolean; isLoadingMore: boolean; loadMore?: () => void | Promise<void> }
  > = {
    notlar: { hasMore: hasMorePosts, isLoadingMore: isLoadingMorePosts, loadMore: onLoadMorePosts },
    kaydedilenler: {
      hasMore: hasMoreSavedPosts,
      isLoadingMore: isLoadingMoreSavedPosts,
      loadMore: onLoadMoreSavedPosts,
    },
    taslaklar: {
      hasMore: hasMoreDrafts,
      isLoadingMore: isLoadingMoreDrafts,
      loadMore: onLoadMoreDrafts,
    },
    arsiv: {
      hasMore: hasMoreArchived,
      isLoadingMore: isLoadingMoreArchived,
      loadMore: onLoadMoreArchived,
    },
  };
  const currentHasMore = paging[activeTab].hasMore;
  const currentIsLoadingMore = paging[activeTab].isLoadingMore;
  const currentLoadMore = paging[activeTab].loadMore;

  const availableStatuses = useMemo(
    () =>
      Array.from(
        new Set(
          visiblePosts
            .map((p) => p.status)
            .filter((s): s is string => typeof s === "string" && s.trim() !== "")
        )
      ).sort((a, b) => a.localeCompare(b, "tr")),
    [visiblePosts]
  );

  const filtered = useMemo(() => {
    const q = localQuery.trim();
    let result = q ? visiblePosts.filter((p) => matchesQuery(p, q)) : visiblePosts;
    if (activeCategory.trim()) {
      const variants = getCategoryVariants(activeCategory.trim());
      result =
        variants.length > 0
          ? result.filter((p) => variants.includes(p.category))
          : result.filter((p) => p.category === activeCategory.trim());
    }
    result = result.filter((p) => matchesAdvancedFilters(p, sortFilter));
    result = result.filter((p) => postMatchesTags(p, activeTags));
    // Your own pinned notes stay on top in the default order; a saved note's pin is its author's.
    return applySortFilter(result, sortFilter, { pinnedFirst: activeTab === "notlar" });
  }, [visiblePosts, localQuery, activeCategory, activeTags, sortFilter, activeTab]);

  const stats = useMemo(() => {
    if (notesSummary) return { total: notesSummary.total, avgRating: notesSummary.avgRating };
    const rated = allPosts.filter((p) => p.rating > 0);
    const avgRating = rated.length > 0 ? rated.reduce((s, p) => s + p.rating, 0) / rated.length : 0;
    return { total: allPosts.length, avgRating };
  }, [allPosts, notesSummary]);

  const [featured, ...rest] = filtered;
  const hasSearch =
    localQuery.trim() !== "" ||
    activeCategory.trim() !== "" ||
    hasActiveSortFilters(sortFilter, defaultSortFilter) ||
    activeTags.length > 0;
  const listed = hasSearch || viewMode !== "grid" ? filtered : rest;
  // While more is coming the shelf shows full rows only (12 fits its 3, 4 and 6 columns).
  const displayedPosts =
    viewMode === "shelf" && currentHasMore && listed.length > 12
      ? listed.slice(0, Math.floor(listed.length / 12) * 12)
      : listed;
  // Months only make sense while the list runs in date order.
  const inDateOrder = sortFilter.sort === "newest" || sortFilter.sort === "oldest";
  const diary =
    viewMode === "list" && inDateOrder && activeTab !== "kaydedilenler"
      ? groupPostsByMonth(filtered, {
          pinnedFirst: activeTab === "notlar" && sortFilter.sort === "newest",
        })
      : null;

  /* ── Infinite scroll observer ── */

  useEffect(() => {
    if (!currentHasMore || currentIsLoadingMore || !currentLoadMore) return;
    const node = loadMoreRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) currentLoadMore();
      },
      { rootMargin: "240px 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [activeTab, currentHasMore, currentIsLoadingMore, currentLoadMore, filtered.length]);

  /* ── Whole list for browser-side sorting ── */

  // Sort and the advanced filters run here, not in the paged query (outside "notlar" so do
  // category, tag and search), so they must see the whole list, not the pages loaded so far
  // (ERR-DATA-013). The open Filtreler dialog needs it too: its status options come from the
  // list. The loaders clear their cursor on error, which ends the loop.
  const needsWholeList =
    advancedOpen ||
    hasActiveSortFilters(sortFilter, defaultSortFilter) ||
    (activeTab !== "notlar" &&
      (localQuery.trim() !== "" || activeCategory.trim() !== "" || activeTags.length > 0));
  const wholeListPending = needsWholeList && currentHasMore;

  useEffect(() => {
    if (!needsWholeList || !currentHasMore || currentIsLoadingMore || !currentLoadMore) return;
    void currentLoadMore();
  }, [needsWholeList, currentHasMore, currentIsLoadingMore, currentLoadMore]);

  /* ── Early return ── */

  if (
    allPosts.length === 0 &&
    savedPosts.length === 0 &&
    draftPosts.length === 0 &&
    archivedPosts.length === 0
  )
    return null;

  /* ── Handlers ── */

  const handleTabChange = (tab: PostsTab) => {
    setActiveTab(tab);
    updateNotesUrl({ tab });
  };

  const handleCategoryChange = (cat: string) => {
    setActiveCategory(cat);
    updateNotesUrl({ category: cat });
  };

  const handleClearFilters = () => {
    setLocalQuery("");
    setActiveCategory("");
    setSortFilter(defaultSortFilter);
    setActiveTags([]);
    updateNotesUrl({ category: "", q: "", tags: [] });
  };

  const handleClearTags = () => {
    setActiveTags([]);
    updateNotesUrl({ tags: [] });
  };

  /* ── Render ── */

  return (
    <div className="mx-auto max-w-6xl px-3 pt-1 pb-4 sm:px-6 sm:pt-3 sm:pb-5">
      {/* Header — mobile: stacked compact, desktop: side by side */}
      <div className="mb-4 space-y-2 sm:flex sm:items-end sm:justify-between sm:space-y-0">
        <PostsTabSwitcher
          activeTab={activeTab}
          totalNotes={stats.total}
          totalSaved={savedPosts.length}
          totalDrafts={draftsTotal ?? draftPosts.length}
          totalArchived={archivedTotal ?? archivedPosts.length}
          hasMoreSaved={hasMoreSavedPosts}
          resultCount={hasSearch && !currentHasMore ? filtered.length : undefined}
          onTabChange={handleTabChange}
        />
        <PostsToolbar
          sortFilter={sortFilter}
          onSortFilterChange={setSortFilter}
          defaultSortFilter={defaultSortFilter}
          totalCount={visiblePosts.length}
          // No "3/12" from a partial list: the counter waits until every page is in.
          filteredCount={wholeListPending ? visiblePosts.length : filtered.length}
          availableStatuses={availableStatuses}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          onAdvancedOpenChange={setAdvancedOpen}
        />
      </div>

      {/* The header links the categories of your own notes, but drops a search or tag filter:
          the pills appear when there is one to narrow down. */}
      {(activeTab !== "notlar" ||
        activeCategory.trim() !== "" ||
        localQuery.trim() !== "" ||
        activeTags.length > 0) && (
        <CategoryPills activeCategory={activeCategory} onCategoryChange={handleCategoryChange} />
      )}

      <ActiveTagFilters
        activeTags={activeTags}
        onToggleTag={toggleTag}
        onClearAll={handleClearTags}
      />

      {/* Content */}
      {filtered.length === 0 && isRefreshingPosts && activeTab === "notlar" ? (
        // New filters are loading: a skeleton, not "Sonuç bulunamadı." for the old list
        <div className="space-y-4" aria-busy="true">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-40 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--bg-card)]"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <PostsEmptyState
          hasVisiblePosts={visiblePosts.length > 0}
          activeTab={activeTab}
          hasSearch={hasSearch}
          hasMore={currentHasMore}
          isLoadingMore={currentIsLoadingMore}
          onClearFilters={handleClearFilters}
          onLoadMore={currentLoadMore}
        />
      ) : (
        <>
          {featured && !hasSearch && viewMode === "grid" && (
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            >
              <FeaturedCard post={featured} activeTab={activeTab} />
            </motion.div>
          )}

          {/* Entry motion is each card's own scroll-linked `dn-reveal` (CSS): it never hides
              server-rendered cards and staggers the second column. */}
          {viewMode === "shelf" ? (
            <div className="grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-4 sm:gap-x-5 sm:gap-y-8 lg:grid-cols-6">
              {displayedPosts.map((post, index) => (
                <PostShelfCard key={post.id} post={post} priority={index < 6} />
              ))}
            </div>
          ) : diary ? (
            <div className="space-y-8">
              {diary.map((group) => (
                <section key={group.key} aria-label={group.label}>
                  <div className="mb-2 flex items-center gap-4">
                    <h2 className="shrink-0 text-[17px] font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                      {group.label}
                    </h2>
                    <div className="h-px flex-1 bg-[var(--border)]" />
                  </div>
                  {group.items.map(({ post, day }) => (
                    <PostListCard
                      key={post.id}
                      post={post}
                      day={day}
                      diary
                      showFlags={activeTab !== "kaydedilenler" && day !== null}
                    />
                  ))}
                </section>
              ))}
            </div>
          ) : viewMode === "list" ? (
            <div>
              {displayedPosts.map((post) => (
                <PostListCard
                  key={post.id}
                  post={post}
                  day={null}
                  showFlags={activeTab !== "kaydedilenler"}
                />
              ))}
            </div>
          ) : (
            <div
              className={`grid grid-cols-1 gap-4 md:grid-cols-2 ${currentHasMore ? "" : "[&>:last-child:nth-child(odd)]:md:col-span-2"}`}
            >
              {displayedPosts.map((post, index) => (
                <NoteRowCard
                  key={post.id}
                  post={post}
                  index={index}
                  activeTags={activeTags}
                  onToggleTag={toggleTag}
                  // Someone else's pin means nothing in your saved notes.
                  flags={activeTab === "kaydedilenler" ? "none" : "all"}
                />
              ))}
            </div>
          )}

          {(currentHasMore || currentIsLoadingMore) && (
            <div ref={loadMoreRef} className="flex justify-center py-6">
              <button
                onClick={() => currentLoadMore?.()}
                disabled={!currentHasMore || currentIsLoadingMore}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg-card)] px-5 py-2.5 text-sm font-medium text-[var(--text-secondary)] transition-colors duration-200 hover:border-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <CaretDownIcon size={15} weight="bold" aria-hidden />
                {(() => {
                  if (currentIsLoadingMore) return "Daha fazla yükleniyor...";
                  if (currentHasMore) return "Daha Fazla Yükle";
                  return "Tüm içerikler yüklendi";
                })()}
              </button>
            </div>
          )}
        </>
      )}

      {/* After the notes, like the guides on Koleksiyonlar and İstek Listesi. */}
      {activeTab === "kaydedilenler" && <SavedPostsGuide />}
    </div>
  );
}
