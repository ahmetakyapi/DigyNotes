"use client";

import { CategoryIcon } from "@/components/CategoryIcon";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import toast from "react-hot-toast";
import { motion, useReducedMotion } from "motion/react";
import {
  BookmarkSimpleIcon,
  CheckIcon,
  MagnifyingGlassIcon,
  MinusCircleIcon,
  PlusIcon,
  StarIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import {
  FIXED_CATEGORIES,
  getCategoryLabel,
  getSearchTabForCategory,
  normalizeCategory,
} from "@/lib/categories";
import { ORGANIZATION_SURFACES } from "@/lib/organization";
import { getClientErrorMessage, isAuthenticationError, requestJson } from "@/lib/client-api";
import { foldSearchText } from "@/lib/text";
import { OrganizationGuide } from "@/components/OrganizationGuide";
import { MediaSearch, MediaSearchResult } from "@/components/MediaSearch";
import { NoteCover } from "@/components/NoteCover";
import { ResilientImage } from "@/components/ResilientImage";
import { PageHeader, Em } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { showUndoToast } from "@/components/undo-toast";
import { WishlistItem } from "@/types";

const EASE = [0.16, 1, 0.3, 1] as const;
const WATCHLIST_CATEGORIES = FIXED_CATEGORIES.filter((category) => category !== "other");
type WatchlistSort = "recent" | "title" | "rating";
const WATCHLIST_LABEL = ORGANIZATION_SURFACES.watchlist.label;

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function WatchlistPage() {
  const router = useRouter();
  const { status } = useSession();
  const reduceMotion = useReducedMotion();
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [activeCategory, setActiveCategory] =
    useState<(typeof WATCHLIST_CATEGORIES)[number]>("movies");
  const [selectedResult, setSelectedResult] = useState<MediaSearchResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [pendingExternalId, setPendingExternalId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<WatchlistSort>("recent");

  useEffect(() => {
    if (status === "unauthenticated") {
      setLoading(false);
      return;
    }

    if (status !== "authenticated") {
      return;
    }

    setLoadError(false);
    fetch("/api/watchlist")
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status));
        return res.json();
      })
      .then((data) => {
        const nextItems = Array.isArray(data) ? data : [];
        setItems(nextItems);
        const firstCategoryWithItems = WATCHLIST_CATEGORIES.find((category) =>
          nextItems.some((item) => normalizeCategory(item.category) === category)
        );
        if (firstCategoryWithItems) {
          setActiveCategory(firstCategoryWithItems);
        }
        setLoading(false);
      })
      .catch(() => {
        setLoadError(true);
        setLoading(false);
      });
  }, [status, reloadKey]);

  const retryLoad = () => {
    setLoading(true);
    setReloadKey((key) => key + 1);
  };

  useEffect(() => {
    setSelectedResult(null);
    setSearchQuery("");
  }, [activeCategory]);

  const countsByCategory = useMemo(
    () =>
      WATCHLIST_CATEGORIES.reduce(
        (acc, category) => {
          acc[category] = items.filter(
            (item) => normalizeCategory(item.category) === category
          ).length;
          return acc;
        },
        {} as Record<(typeof WATCHLIST_CATEGORIES)[number], number>
      ),
    [items]
  );

  const populatedCategoryCount = useMemo(
    () => WATCHLIST_CATEGORIES.filter((category) => (countsByCategory[category] ?? 0) > 0).length,
    [countsByCategory]
  );

  const filteredItems = useMemo(() => {
    const query = foldSearchText(searchQuery.trim());
    const nextItems = items.filter((item) => {
      if (normalizeCategory(item.category) !== activeCategory) return false;
      if (!query) return true;

      return foldSearchText(
        [item.title, item.creator ?? "", item.excerpt ?? "", item.years ?? ""].join(" ")
      ).includes(query);
    });

    return nextItems.sort((left, right) => {
      if (sortBy === "title") {
        return left.title.localeCompare(right.title, "tr");
      }

      if (sortBy === "rating") {
        return (right.externalRating ?? 0) - (left.externalRating ?? 0);
      }

      return new Date(right.addedAt).getTime() - new Date(left.addedAt).getTime();
    });
  }, [activeCategory, items, searchQuery, sortBy]);

  const getResultExternalId = (result: MediaSearchResult) =>
    result.externalId || `${activeCategory}:${result.title}:${result.years ?? ""}`;

  const isSelectedResultSaved = Boolean(
    selectedResult &&
    items.some(
      (item) =>
        normalizeCategory(item.category) === activeCategory &&
        item.externalId === getResultExternalId(selectedResult)
    )
  );

  const addToWatchlist = async (result: MediaSearchResult) => {
    const externalId = getResultExternalId(result);

    if (
      items.some(
        (item) =>
          normalizeCategory(item.category) === activeCategory && item.externalId === externalId
      )
    ) {
      setSelectedResult(result);
      toast(`Bu içerik zaten ${WATCHLIST_LABEL.toLocaleLowerCase("tr-TR")}nde`);
      return;
    }
    setPendingExternalId(externalId);

    try {
      const data = await requestJson<WishlistItem>(
        "/api/watchlist",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            category: activeCategory,
            title: result.title,
            creator: result.creator,
            years: result.years,
            image: result.image,
            excerpt: result.excerpt,
            externalRating: result.externalRating ?? null,
            externalId,
          }),
        },
        `${WATCHLIST_LABEL} kaydı eklenemedi.`
      );

      setItems((prev) => {
        const next = prev.filter((item) => item.id !== data.id);
        return [data, ...next];
      });
      setSelectedResult(result);
      toast.success(`${WATCHLIST_LABEL}ne eklendi`);
    } catch (error) {
      toast.error(getClientErrorMessage(error, `${WATCHLIST_LABEL} kaydı eklenemedi.`));
      if (isAuthenticationError(error)) {
        router.push("/login");
      }
    } finally {
      setPendingExternalId(null);
    }
  };

  /** Puts a removed item back at its old place; it keeps the date it was first added. */
  const restoreItem = async (item: WishlistItem, index: number) => {
    try {
      const saved = await requestJson<WishlistItem>(
        "/api/watchlist",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(item),
        },
        `${WATCHLIST_LABEL} kaydı geri alınamadı.`
      );
      setItems((prev) => {
        const next = prev.filter((other) => other.id !== saved.id);
        next.splice(Math.min(index, next.length), 0, saved);
        return next;
      });
    } catch (error) {
      toast.error(getClientErrorMessage(error, `${WATCHLIST_LABEL} kaydı geri alınamadı.`));
    }
  };

  const removeItem = async (id: string) => {
    const index = items.findIndex((item) => item.id === id);
    const removed = items[index];
    // The next card's button (or the previous one at the end) takes the focus over.
    const buttons = Array.from(document.querySelectorAll<HTMLElement>("[data-watchlist-remove]"));
    const position = buttons.findIndex((button) => button.dataset.watchlistRemove === id);
    const nextFocus = buttons[position + 1] ?? buttons[position - 1];
    setDeletingId(id);
    try {
      await requestJson<{ success: boolean }>(
        `/api/watchlist/${id}`,
        { method: "DELETE" },
        `${WATCHLIST_LABEL} kaydı silinemedi.`
      );
      setItems((prev) => prev.filter((item) => item.id !== id));
      nextFocus?.focus({ preventScroll: true });
      showUndoToast(
        `${removed.title} listeden kaldırıldı`,
        () => void restoreItem(removed, index),
        `watchlist-undo-${id}`
      );
    } catch (error) {
      toast.error(getClientErrorMessage(error, `${WATCHLIST_LABEL} kaydı silinemedi.`));
      if (isAuthenticationError(error)) {
        router.push("/login");
      }
    } finally {
      setDeletingId(null);
    }
  };

  if (status === "unauthenticated") {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-3xl items-center justify-center px-4">
        <div className="w-full">
          <EmptyState
            icon={<BookmarkSimpleIcon size={22} weight="duotone" />}
            title={
              <>
                İstek Listen İçin <Em>Giriş Yap</Em>
              </>
            }
            description="Sonra izlemek, okumak ya da gitmek istediklerini kaydetmek için giriş yapman gerekiyor."
            primary={{ label: "Giriş Yap", href: "/login" }}
          />
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <PageHeader
        index="12"
        eyebrow="İstek Listesi"
        title={
          <>
            <Em>İstek Listen</Em>
          </>
        }
        description="Sonra izlemek, okumak ya da gitmek istediklerini buraya ekle."
        stats={
          loading || loadError
            ? undefined
            : [
                { value: items.length, label: "Kayıt" },
                { value: populatedCategoryCount, label: "Kategori" },
              ]
        }
      />

      {/* ── Kategori seçimi + Arama ── */}
      <section className="mb-6">
        {/* LAYOUT: Pill category tabs (horizontal scroll on mobile) → search composer card → selected result strip. */}
        <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
          {WATCHLIST_CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setActiveCategory(category)}
              aria-pressed={activeCategory === category}
              className={`flex min-h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-[13px] font-medium transition-colors duration-200 ${
                activeCategory === category
                  ? "border-accent bg-accent text-[var(--text-on-accent)]"
                  : "border-[var(--border)] bg-transparent text-[var(--text-secondary)] hover:border-[var(--text-faint)] hover:text-[var(--text-primary)]"
              }`}
            >
              <CategoryIcon category={category} size={15} />
              {getCategoryLabel(category)}
              <span
                className={`dn-mono text-[12px] ${
                  activeCategory === category ? "" : "text-[var(--text-muted)]"
                }`}
              >
                {countsByCategory[category] ?? 0}
              </span>
            </button>
          ))}
        </div>

        <div className="rounded-[24px] border border-[var(--border)] bg-[var(--bg-card)] p-4 transition-colors duration-500 ease-out-expo focus-within:border-[var(--text-faint)] sm:p-5">
          <p className="mb-3 text-[12.5px] font-medium text-[var(--text-muted)]">
            {getCategoryLabel(activeCategory)} Ara ve Ekle
          </p>
          <MediaSearch
            category={activeCategory}
            lockedTab={getSearchTabForCategory(activeCategory) ?? "film"}
            onSelect={setSelectedResult}
            onAction={addToWatchlist}
            actionLabel={pendingExternalId ? "Ekleniyor..." : "Listeye Ekle"}
          />
        </div>

        {selectedResult && (
          <div className="mt-3 flex items-center gap-4 rounded-[22px] border border-[var(--border)] bg-[var(--bg-card)] p-4">
            {selectedResult.image ? (
              <div className="relative h-20 w-14 shrink-0 overflow-hidden rounded-[12px] border border-[var(--border)]">
                <ResilientImage
                  src={selectedResult.image}
                  alt={selectedResult.title}
                  fill
                  sizes="56px"
                  className="object-cover"
                />
              </div>
            ) : (
              <div className="dn-display flex h-20 w-14 shrink-0 items-center justify-center rounded-[12px] border border-[var(--border)] bg-[var(--bg-base)] text-2xl text-[var(--text-faint)] italic">
                {selectedResult.title.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <h3 className="line-clamp-1 text-sm font-semibold text-[var(--text-primary)]">
                {selectedResult.title}
              </h3>
              {(selectedResult.creator || selectedResult.years) && (
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                  {[selectedResult.creator, selectedResult.years].filter(Boolean).join(" · ")}
                </p>
              )}
              {selectedResult.excerpt && (
                <p className="mt-1 line-clamp-1 text-xs text-[var(--text-secondary)]">
                  {selectedResult.excerpt}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => addToWatchlist(selectedResult)}
              disabled={pendingExternalId !== null || isSelectedResultSaved}
              className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[var(--gold)] px-5 text-xs font-semibold text-[var(--text-on-accent)] transition duration-300 hover:bg-[var(--gold-light)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSelectedResultSaved ? (
                <CheckIcon size={14} weight="bold" aria-hidden />
              ) : (
                <PlusIcon size={14} weight="bold" aria-hidden />
              )}
              {isSelectedResultSaved
                ? "Listede"
                : pendingExternalId !== null
                  ? "Ekleniyor..."
                  : "Ekle"}
            </button>
          </div>
        )}
      </section>

      {/* ── Liste ── */}
      <section>
        {/* LAYOUT: Section heading (grotesk title, count beneath it) left, search + sort pills right; 1/2/3 col poster cards. */}
        <div className="mt-12 mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold tracking-[-0.03em] text-[var(--text-primary)]">
              {getCategoryLabel(activeCategory)} <Em>Listesi</Em>
            </h2>
            <p className="mt-1.5 text-[12.5px] font-medium text-[var(--text-muted)]">
              {filteredItems.length === (countsByCategory[activeCategory] ?? 0)
                ? `${filteredItems.length} kayıt`
                : `${filteredItems.length}/${countsByCategory[activeCategory] ?? 0} kayıt`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="relative block">
              <MagnifyingGlassIcon
                size={14}
                weight="bold"
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--text-muted)]"
              />
              <input
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Ara..."
                aria-label="İstek listesinde ara"
                className="h-10 w-full rounded-full border border-[var(--border)] bg-[var(--bg-card)] pr-3 pl-8 text-[16px] text-[var(--text-primary)] outline-hidden transition-colors focus:border-accent focus:ring-3 focus:ring-accent/15 sm:w-44 sm:text-xs"
              />
            </label>
            <select
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value as WatchlistSort)}
              aria-label="Sıralama"
              className="h-10 cursor-pointer rounded-full border border-[var(--border)] bg-[var(--bg-card)] px-3 text-[16px] text-[var(--text-secondary)] outline-hidden transition-colors focus:border-accent focus:ring-3 focus:ring-accent/15 sm:text-xs"
            >
              <option value="recent">Yeni</option>
              <option value="title">A-Z</option>
              <option value="rating">Puan</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-80 animate-pulse rounded-[24px] border border-[var(--border)] bg-[var(--bg-card)]"
              />
            ))}
          </div>
        ) : loadError ? (
          <EmptyState
            icon={<WarningCircleIcon size={22} weight="duotone" />}
            title={
              <>
                Liste <Em>Yüklenemedi</Em>
              </>
            }
            description="Bağlantını kontrol edip tekrar dene."
            primary={{ label: "Tekrar Dene", onClick: retryLoad }}
          />
        ) : filteredItems.length === 0 ? (
          <EmptyState
            compact={Boolean(searchQuery.trim())}
            icon={
              searchQuery.trim() ? (
                <MagnifyingGlassIcon size={22} weight="duotone" />
              ) : (
                <BookmarkSimpleIcon size={22} weight="duotone" />
              )
            }
            title={
              searchQuery.trim() ? (
                <>
                  Aramana Uyan <Em>Kayıt</Em> Yok
                </>
              ) : (
                <>
                  {getCategoryLabel(activeCategory)} Listen Henüz <Em>Boş</Em>
                </>
              )
            }
            description={
              searchQuery.trim()
                ? "Başka bir kelime dene ya da aramayı temizle."
                : "Yukarıdaki aramayı kullanarak ilk kaydını ekleyebilirsin."
            }
            primary={
              searchQuery.trim()
                ? { label: "Aramayı Temizle", onClick: () => setSearchQuery("") }
                : undefined
            }
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item, i) => (
              <motion.article
                key={item.id}
                initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, ease: EASE, delay: Math.min(i, 8) * 0.05 }}
                className="group flex flex-col overflow-hidden rounded-[24px] border border-[var(--border)] bg-[var(--bg-card)] transition-colors duration-500 ease-out-expo hover:border-[var(--text-faint)]"
              >
                <NoteCover
                  image={item.image}
                  category={item.category}
                  alt={item.title}
                  className="h-56 shrink-0"
                >
                  {typeof item.externalRating === "number" && item.externalRating > 0 && (
                    <div className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-ink/75 px-2.5 py-1 text-[12.5px] font-semibold text-[var(--media-text-primary)]">
                      <StarIcon size={11} weight="fill" className="text-[var(--media-accent)]" />
                      {item.externalRating.toFixed(1).replace(".", ",")}
                    </div>
                  )}
                </NoteCover>
                <div className="flex flex-1 flex-col p-5">
                  <p className="text-[12.5px] font-medium text-[var(--text-muted)]">
                    {[getCategoryLabel(item.category), item.years].filter(Boolean).join(" · ")}
                  </p>
                  <h3 className="mt-2 line-clamp-2 text-lg leading-snug font-bold tracking-[-0.02em] text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                  {item.creator && (
                    <p className="mt-1 line-clamp-1 text-[13px] text-[var(--text-muted)]">
                      {item.creator}
                    </p>
                  )}
                  {item.excerpt && (
                    <p className="mt-3 line-clamp-2 text-sm leading-6 text-[var(--text-secondary)]">
                      {item.excerpt}
                    </p>
                  )}
                  <div className="mt-auto pt-4">
                    <div className="flex items-center justify-between gap-3 border-t border-[var(--border)] pt-3.5 text-[12.5px] font-medium text-[var(--text-muted)]">
                      <span>Eklendi {formatDate(item.addedAt)}</span>
                      <button
                        type="button"
                        data-watchlist-remove={item.id}
                        onClick={() => removeItem(item.id)}
                        disabled={deletingId === item.id}
                        aria-label={`${item.title} listeden kaldır`}
                        className="-mr-2 inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium text-[var(--text-muted)] transition-colors duration-200 hover:bg-danger/10 hover:text-danger focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-hidden active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <MinusCircleIcon size={14} weight="bold" aria-hidden />
                        {deletingId === item.id ? "Kaldırılıyor…" : "Kaldır"}
                      </button>
                    </div>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </section>

      <section className="mt-14">
        <OrganizationGuide
          current="watchlist"
          title="İstek Listesi Ne İşe Yarar?"
          description="Henüz izlemediğin, okumadığın ya da gitmediğin şeyleri burada tutarsın. Sonra tekrar bakmak istediğin notlar için Kaydettiklerim'i, notlarını bir konu altında toplamak için Koleksiyonlar'ı kullan."
        />
      </section>
    </main>
  );
}
