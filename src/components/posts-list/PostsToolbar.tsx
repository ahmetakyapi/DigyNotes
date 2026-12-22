"use client";

import React from "react";
import Link from "next/link";
import { CategoryIcon } from "@/components/CategoryIcon";
import {
  BookmarkSimpleIcon,
  BooksIcon,
  CaretDownIcon,
  ListBulletsIcon,
  MagnifyingGlassIcon,
  SquaresFourIcon,
  XIcon,
} from "@phosphor-icons/react";
import type { SortFilterState } from "@/components/SortFilterBar";
import { SortFilterBar } from "@/components/SortFilterBar";
import { EmptyState } from "@/components/ui/EmptyState";
import { Em } from "@/components/ui/PageHeader";
import TagBadge from "@/components/TagBadge";
import { OrganizationGuide } from "@/components/OrganizationGuide";
import { FIXED_CATEGORIES, getCategoryLabel } from "@/lib/categories";
import type { PostsViewMode, PostsTab } from "./posts-list-types";

/* ── Tab switcher (Notlar / Kaydettiklerim / Taslaklar / Arşiv) ── */

const TAB_CONFIG: { key: PostsTab; label: string; countKey: string }[] = [
  { key: "notlar", label: "Notlar", countKey: "totalNotes" },
  { key: "kaydedilenler", label: "Kaydettiklerim", countKey: "totalSaved" },
  { key: "taslaklar", label: "Taslaklar", countKey: "totalDrafts" },
  { key: "arsiv", label: "Arşiv", countKey: "totalArchived" },
];

export function PostsTabSwitcher({
  activeTab,
  totalNotes,
  totalSaved,
  totalDrafts = 0,
  totalArchived = 0,
  hasMoreSaved = false,
  resultCount,
  onTabChange,
}: {
  readonly activeTab: PostsTab;
  readonly totalNotes: number;
  readonly totalSaved: number;
  readonly totalDrafts?: number;
  readonly totalArchived?: number;
  /** More saved notes exist than are loaded, so the count reads "12+". */
  readonly hasMoreSaved?: boolean;
  /** Matches of the current search or filter; left out while more may still load. */
  readonly resultCount?: number;
  readonly onTabChange: (tab: PostsTab) => void;
}) {
  const counts: Record<string, number> = {
    totalNotes,
    totalSaved,
    totalDrafts,
    totalArchived,
  };

  const activeLabel =
    activeTab === "notlar"
      ? "not"
      : activeTab === "kaydedilenler"
        ? "kayıt"
        : activeTab === "taslaklar"
          ? "taslak"
          : "arşiv";

  // Taslaklar ve Arşiv sekmelerini sadece içerik varsa göster
  const visibleTabs = TAB_CONFIG.filter(
    (t) =>
      t.key === "notlar" ||
      t.key === "kaydedilenler" ||
      counts[t.countKey] > 0 ||
      activeTab === t.key
  );

  return (
    <div className="flex min-w-0 items-center gap-2 sm:gap-3">
      <div className="flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full border border-[var(--border)] bg-[var(--surface-strong)] p-0.5 sm:gap-1 sm:p-1">
        {visibleTabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => onTabChange(tab.key)}
            aria-pressed={activeTab === tab.key}
            className={`inline-flex min-h-9 shrink-0 cursor-pointer items-center rounded-full px-3 text-xs font-semibold transition-colors sm:min-h-8 sm:px-4 sm:text-sm ${
              activeTab === tab.key
                ? "bg-accent text-[var(--text-on-accent)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            {tab.label}
            {tab.key !== "notlar" && counts[tab.countKey] > 0 && (
              <span className="ml-1.5 text-[12px] opacity-70">
                {counts[tab.countKey]}
                {tab.key === "kaydedilenler" && hasMoreSaved ? "+" : ""}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* The totals stand in the greeting and on the tabs; a count here only for a filtered list. */}
      {resultCount !== undefined && (
        <span role="status" className="hidden text-[12.5px] text-[var(--text-muted)] sm:inline">
          {resultCount} {activeLabel}
        </span>
      )}
    </div>
  );
}

/* ── View toggle + Sort/filter bar ── */

const VIEW_MODES = [
  { key: "grid", label: "Kart", Icon: SquaresFourIcon },
  { key: "shelf", label: "Raf", Icon: BooksIcon },
  { key: "list", label: "Liste", Icon: ListBulletsIcon },
] as const satisfies readonly { key: PostsViewMode; label: string; Icon: unknown }[];

export function PostsToolbar({
  sortFilter,
  onSortFilterChange,
  defaultSortFilter,
  totalCount,
  filteredCount,
  availableStatuses,
  viewMode,
  onViewModeChange,
  onAdvancedOpenChange,
}: {
  readonly sortFilter: SortFilterState;
  readonly onSortFilterChange: (v: SortFilterState) => void;
  readonly defaultSortFilter: SortFilterState;
  readonly totalCount: number;
  readonly filteredCount: number;
  readonly availableStatuses: string[];
  readonly viewMode: PostsViewMode;
  readonly onViewModeChange: (v: PostsViewMode) => void;
  readonly onAdvancedOpenChange?: (open: boolean) => void;
}) {
  return (
    <div className="w-full sm:w-auto">
      <SortFilterBar
        value={sortFilter}
        onChange={onSortFilterChange}
        totalCount={totalCount}
        filteredCount={filteredCount}
        availableStatuses={availableStatuses}
        defaultValue={defaultSortFilter}
        onAdvancedOpenChange={onAdvancedOpenChange}
        inlineContent={
          <div
            role="group"
            aria-label="Görünüm"
            className="inline-flex h-[42px] items-center rounded-full border border-[var(--border)] bg-[var(--surface-strong)] p-0.5 sm:h-10 sm:p-1"
          >
            {VIEW_MODES.map(({ key, label, Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => onViewModeChange(key)}
                aria-label={`${label} görünümü`}
                aria-pressed={viewMode === key}
                className={`inline-flex h-full cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-hidden ${
                  viewMode === key
                    ? "bg-accent text-[var(--text-on-accent)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Icon size={15} weight={viewMode === key ? "fill" : "regular"} aria-hidden />
                <span className="hidden lg:inline">{label}</span>
              </button>
            ))}
          </div>
        }
      />
    </div>
  );
}

/* ── Category pills ── */

export function CategoryPills({
  activeCategory,
  onCategoryChange,
}: {
  readonly activeCategory: string;
  readonly onCategoryChange: (cat: string) => void;
}) {
  const pillClass = (active: boolean) =>
    `inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold transition-colors ${
      active
        ? "border-accent/35 bg-accent/10 text-[var(--gold)]"
        : "border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
    }`;

  return (
    <div className="mb-4 hidden flex-wrap items-center gap-2 sm:flex">
      <button
        type="button"
        onClick={() => onCategoryChange("")}
        aria-pressed={activeCategory.trim() === ""}
        className={pillClass(activeCategory.trim() === "")}
      >
        Tümü
      </button>
      {FIXED_CATEGORIES.map((key) => (
        <button
          key={key}
          type="button"
          onClick={() => onCategoryChange(key)}
          aria-pressed={activeCategory === key}
          className={pillClass(activeCategory === key)}
        >
          <CategoryIcon category={key} size={16} />
          {getCategoryLabel(key)}
        </button>
      ))}
    </div>
  );
}

/* ── Active tag filter chips ── */

export function ActiveTagFilters({
  activeTags,
  onToggleTag,
  onClearAll,
}: {
  readonly activeTags: readonly string[];
  readonly onToggleTag: (name: string) => void;
  readonly onClearAll: () => void;
}) {
  if (activeTags.length === 0) return null;

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <span className="text-xs text-[var(--text-muted)]">Etiket:</span>
      {activeTags.map((name) => (
        <TagBadge key={name} tag={{ id: name, name }} active onRemove={onToggleTag} />
      ))}
      <button
        onClick={onClearAll}
        className="text-xs text-[var(--text-muted)] transition-colors hover:text-danger"
      >
        Temizle
      </button>
    </div>
  );
}

/* ── Saved-posts organization guide ── */

export function SavedPostsGuide() {
  return (
    <div className="mt-12">
      <OrganizationGuide
        current="bookmarks"
        title="Kaydettiklerim Ne İçin Var?"
        description="Bu alan hızlı geri dönüş içindir. Henüz nota dönüşmeyen şeyleri İstek Listesi'nde beklet, tamamlanmış notları ise Koleksiyonlar altında daha kalıcı biçimde grupla."
      />
    </div>
  );
}

/* ── Saved tab empty state: explains how saving works ── */

export function SavedEmptyState({ headingLevel }: { readonly headingLevel?: "h1" }) {
  return (
    <div className="mt-6">
      <EmptyState
        headingLevel={headingLevel}
        icon={<BookmarkSimpleIcon size={22} weight="duotone" />}
        title={
          <>
            Henüz <Em>Kaydettiğin</Em> Not Yok
          </>
        }
        description={
          <>
            Bir notu okurken{" "}
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-2 py-0.5 align-middle text-[12px] font-medium text-[var(--text-primary)]">
              <BookmarkSimpleIcon size={12} aria-hidden />
              Kaydet
            </span>{" "}
            düğmesine dokun, burada toplansın. Profil menüsündeki Kaydettiklerim de buraya açılır.
          </>
        }
        primary={{ label: "Keşfet'e Göz At", href: "/discover" }}
      />
    </div>
  );
}

/* ── Empty state ── */

export function PostsEmptyState({
  hasVisiblePosts,
  activeTab,
  hasSearch,
  hasMore,
  isLoadingMore,
  onClearFilters,
  onLoadMore,
}: {
  readonly hasVisiblePosts: boolean;
  readonly activeTab: PostsTab;
  readonly hasSearch: boolean;
  readonly hasMore: boolean;
  readonly isLoadingMore: boolean;
  readonly onClearFilters: () => void;
  readonly onLoadMore?: () => void;
}) {
  if (!hasVisiblePosts && activeTab === "kaydedilenler" && !hasMore) return <SavedEmptyState />;

  const canClear = hasSearch || activeTab !== "kaydedilenler" || hasVisiblePosts;

  return (
    <div className="mt-6">
      <EmptyState
        compact
        icon={<MagnifyingGlassIcon size={22} weight="duotone" />}
        title={
          canClear ? (
            <>
              Aramana Uyan Not <Em>Yok</Em>
            </>
          ) : (
            <>
              Bu Sayfada Not <Em>Yok</Em>
            </>
          )
        }
        description={
          hasMore
            ? "Daha eski notlarda olabilir, devamını yükleyip bakabilirsin."
            : canClear
              ? "Daha kısa bir kelime dene ya da filtreleri temizle."
              : undefined
        }
        primary={
          canClear
            ? {
                label: "Filtreleri Temizle",
                onClick: onClearFilters,
                icon: <XIcon size={16} weight="bold" aria-hidden />,
              }
            : undefined
        }
        secondary={
          hasMore && onLoadMore
            ? {
                label: isLoadingMore ? "Yükleniyor..." : "Daha Fazla Yükle",
                onClick: isLoadingMore ? undefined : onLoadMore,
                icon: <CaretDownIcon size={16} weight="bold" aria-hidden />,
              }
            : undefined
        }
      />
    </div>
  );
}
