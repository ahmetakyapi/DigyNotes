"use client";
import React, { use, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import "react-quill-new/dist/quill.snow.css";
import { Post } from "@/types";
import {
  FIXED_CATEGORIES,
  getCategoryLabel,
  isTravelCategory,
  normalizeCategory,
} from "@/lib/categories";
import { CategoryIcon } from "@/components/CategoryIcon";
import { getStatusOptions } from "@/components/StatusBadge";
import type { PlaceResult } from "@/components/PlaceSearch";
import { FormStatusMessage } from "@/components/FormStatusMessage";
import { PageHeader, Em } from "@/components/ui/PageHeader";
import { ArrowLeftIcon, CheckIcon, NotebookIcon, XIcon } from "@phosphor-icons/react";
import toast from "react-hot-toast";
import { getClientErrorMessage, requestJson } from "@/lib/client-api";
import { getExternalRatingMeta } from "@/lib/external-rating";
import { categorySupportsSpoiler } from "@/lib/post-config";
import {
  detectImagePosition,
  formatMissingFieldsMessage,
  getMissingPostFields,
  getPostCategoryFormConfig,
  hasMeaningfulContent,
  type RequiredPostField,
} from "@/lib/post-form";
import { mergePendingTagText } from "@/lib/tag-input";
import { stripHtml } from "@/lib/text";
import { ChoicePills } from "@/components/composer/ChoicePills";
import { CoverCard } from "@/components/composer/CoverCard";
import { NoteFields } from "@/components/composer/NoteFields";
import { TagsCard } from "@/components/composer/TagsCard";
import { WritingCard } from "@/components/composer/WritingCard";
import { focusComposerField } from "@/components/composer/composer-utils";
import { composerCard } from "@/components/composer/composer-styles";
import { useSaveShortcut } from "@/hooks/useSaveShortcut";

const FIELD_ELEMENT_IDS: Record<RequiredPostField, string> = {
  title: "ep-title",
  category: "ep-category",
  content: "ep-content",
};

function createEditSnapshot(input: {
  title: string;
  category: string;
  rating: number;
  status: string;
  hasSpoiler: boolean;
  lat: number | null;
  lng: number | null;
  image: string;
  content: string;
  creator: string;
  years: string;
  locationLabel: string;
  tags: string[];
  externalRating: number | null;
  imagePosition: string;
}) {
  return JSON.stringify(input);
}

export default function EditPostPage({
  params: paramsPromise,
}: {
  params: Promise<{ id: string }>;
}) {
  // Next 16: a page's params arrive as a Promise; client pages unwrap it with `use`.
  const params = use(paramsPromise);
  const router = useRouter();
  const initialSnapshotRef = useRef("");
  /** Cover and crop as loaded: the stored crop stays until the cover URL actually changes. */
  const loadedCoverRef = useRef<{ image: string; position: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [originalCategory, setOriginalCategory] = useState("");

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [rating, setRating] = useState(0);
  const [status, setStatus] = useState("");
  const [hasSpoiler, setHasSpoiler] = useState(false);
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [image, setImage] = useState("");
  const [content, setContent] = useState("");
  const [creator, setCreator] = useState("");
  const [years, setYears] = useState("");
  const [locationLabel, setLocationLabel] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [externalRating, setExternalRating] = useState<number | null>(null);
  const [imagePosition, setImagePosition] = useState("center");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [showRequiredErrors, setShowRequiredErrors] = useState(false);
  const [hasPendingTag, setHasPendingTag] = useState(false);
  const pendingTagTextRef = useRef("");
  const handlePendingTagChange = useCallback((text: string) => {
    pendingTagTextRef.current = text;
    setHasPendingTag(Boolean(text.trim()));
  }, []);
  const config = getPostCategoryFormConfig(category);
  const currentSnapshot = createEditSnapshot({
    title,
    category,
    rating,
    status,
    hasSpoiler,
    lat,
    lng,
    image,
    content,
    creator,
    years,
    locationLabel,
    tags,
    externalRating,
    imagePosition,
  });

  useEffect(() => {
    let cancelled = false;

    const loadPost = async () => {
      setLoading(true);
      setLoadError("");

      try {
        const post = await requestJson<Post>(
          `/api/posts/${params.id}`,
          undefined,
          "İçerik yüklenemedi."
        );

        if (cancelled) return;

        const normalizedCategory = normalizeCategory(post.category);
        const nextStatus = post.status ?? getStatusOptions(normalizedCategory)[0];
        const nextSnapshot = createEditSnapshot({
          title: post.title,
          category: normalizedCategory,
          rating: post.rating ?? 0,
          status: nextStatus,
          hasSpoiler: Boolean(post.hasSpoiler) && categorySupportsSpoiler(normalizedCategory),
          lat: post.lat ?? null,
          lng: post.lng ?? null,
          image: post.image,
          content: post.content,
          creator: post.creator ?? "",
          years: post.years ?? "",
          locationLabel: post.title,
          tags: (post.tags ?? []).map((tag) => tag.name),
          externalRating: post.externalRating ?? null,
          imagePosition: post.imagePosition ?? "center",
        });

        setTitle(post.title);
        setCategory(normalizedCategory);
        setOriginalCategory(normalizedCategory);
        setRating(post.rating ?? 0);
        setStatus(nextStatus);
        setHasSpoiler(Boolean(post.hasSpoiler) && categorySupportsSpoiler(normalizedCategory));
        setLat(post.lat ?? null);
        setLng(post.lng ?? null);
        setImage(post.image);
        setContent(post.content);
        setCreator(post.creator ?? "");
        setYears(post.years ?? "");
        setLocationLabel(post.title);
        setImagePosition(post.imagePosition ?? "center");
        setTags((post.tags ?? []).map((t) => t.name));
        setExternalRating(post.externalRating ?? null);
        loadedCoverRef.current = { image: post.image, position: post.imagePosition ?? "center" };
        initialSnapshotRef.current = nextSnapshot;
        setIsDirty(false);
      } catch (error) {
        if (!cancelled) {
          setLoadError(getClientErrorMessage(error, "İçerik yüklenemedi."));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadPost();

    return () => {
      cancelled = true;
    };
  }, [params.id]);

  useEffect(() => {
    if (loading || !initialSnapshotRef.current) return;
    setIsDirty(initialSnapshotRef.current !== currentSnapshot);
  }, [currentSnapshot, loading]);

  /* No "unsaved changes?" questions on this page (owner, 2026-10-10): buttons and links just
     do their job. The old guard read a stale `isDirty` inside the save handler and fired the
     browser's "Kaydetmediğin değişiklikler var" box right after a successful save. The
     "Kaydedilmedi" badge in the header still shows when there are unsaved edits. */

  // Auto-detect image position based on aspect ratio
  useEffect(() => {
    if (!image) return;
    // A slower earlier cover can finish after a newer one; its result is ignored.
    let cancelled = false;
    const timer = setTimeout(() => {
      detectImagePosition(image, (pos) => {
        if (cancelled) return;
        // The loaded cover keeps its stored crop (opening a note is not an edit).
        const loaded = loadedCoverRef.current;
        setImagePosition(loaded && image === loaded.image ? loaded.position : pos);
      });
    }, 600);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [image]);

  const handleContentChange = useCallback((value: string, _delta: unknown, source: string) => {
    setContent(value);
    /* Quill re-serialises the stored (sanitized) HTML once on load (`<br />` → `<br>`,
       U+00A0 → `&nbsp;`); only typing, paste and the toolbar come in as "user" edits. */
    if (source !== "user" && initialSnapshotRef.current) {
      initialSnapshotRef.current = JSON.stringify({
        ...JSON.parse(initialSnapshotRef.current),
        content: value,
      });
    }
  }, []);

  /* Opened in a fresh tab or from a shared link there is no page to go back to. */
  const goBack = useCallback(() => {
    if (window.history.length > 1) router.back();
    else router.push(`/posts/${params.id}`);
  }, [router, params.id]);

  const categoryMemoryRef = useRef(
    new Map<string, { status: string; externalRating: number | null }>()
  );
  const handleCategoryChange = (cat: string) => {
    // Hidden fields keep their value (the save leaves them out) and each category remembers
    // its own status and score: arrow keys pass through every pill on the way.
    if (cat === category) return;
    categoryMemoryRef.current.set(category, { status, externalRating });
    const remembered = categoryMemoryRef.current.get(cat);
    setCategory(cat);
    setStatus(remembered?.status ?? getStatusOptions(cat)[0]);
    // The score's scale follows the category (TMDB /10 vs Metacritic /5): drop it when that changes.
    if (remembered) setExternalRating(remembered.externalRating);
    else if (getExternalRatingMeta(category).source !== getExternalRatingMeta(cat).source) {
      setExternalRating(null);
    }
  };

  const handlePlaceSelect = (place: PlaceResult) => {
    const main =
      place.address?.city ||
      place.address?.town ||
      place.address?.village ||
      place.display_name.split(",")[0].trim();

    setTitle(main);
    if (!image && place.thumbUrl) setImage(place.thumbUrl);
    if (!years) setYears(new Date().getFullYear().toString());
    setLat(Number.parseFloat(place.lat));
    setLng(Number.parseFloat(place.lon));
    setLocationLabel(place.display_name);
    toast.success("Konum güncellendi");
  };

  const supportsSpoiler = categorySupportsSpoiler(category);
  const missingFields = getMissingPostFields({
    title,
    category,
    hasContent: hasMeaningfulContent(content),
  });
  const invalidFields = new Set<string>(showRequiredErrors ? missingFields : []);

  const doSubmit = async () => {
    // A tag typed without Enter still counts.
    const finalTags = mergePendingTagText(tags, pendingTagTextRef.current);
    if (finalTags.length !== tags.length) setTags(finalTags);

    if (missingFields.length > 0) {
      const message = formatMissingFieldsMessage(missingFields);
      setSubmitError(message);
      setShowRequiredErrors(true);
      toast.error(message);
      focusComposerField(FIELD_ELEMENT_IDS[missingFields[0]]);
      return;
    }
    const plainContent = stripHtml(content);
    const autoExcerpt = plainContent.slice(0, 300);
    setSubmitError("");
    setShowRequiredErrors(false);
    setIsSubmitting(true);
    try {
      await requestJson(
        `/api/posts/${params.id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title,
            category,
            rating,
            status,
            image: image.trim(),
            excerpt: autoExcerpt,
            content,
            creator: config.showCreator ? creator.trim() : "",
            years: years.trim(),
            hasSpoiler: supportsSpoiler ? hasSpoiler : false,
            lat: isTravelCategory(category) ? lat : null,
            lng: isTravelCategory(category) ? lng : null,
            imagePosition,
            tags: finalTags,
            externalRating,
          }),
        },
        "Değişiklikler kaydedilemedi."
      );
      // Saved: straight back to the note with fresh server data.
      initialSnapshotRef.current = currentSnapshot;
      setIsDirty(false);
      toast.success("Değişiklikler kaydedildi");
      // The button stays disabled until the note page replaces the editor.
      router.replace(`/posts/${params.id}`);
      router.refresh();
    } catch (error) {
      setIsSubmitting(false);
      const message = getClientErrorMessage(error, "Değişiklikler kaydedilemedi.");
      setSubmitError(message);
      toast.error(message);
    }
  };

  useSaveShortcut(doSubmit, !loading && !loadError && !isSubmitting);

  if (loading) {
    return (
      <div className="min-h-[calc(100dvh-3.75rem)] py-4 sm:py-6 lg:py-8">
        <div className="mx-auto max-w-6xl space-y-3.5 px-3 sm:space-y-4 sm:px-6">
          <div className="mb-8 h-10 w-56 animate-pulse rounded-full bg-[var(--bg-raised)]" />
          <div className="grid gap-3.5 xl:grid-cols-[minmax(0,1.42fr)_minmax(320px,0.95fr)]">
            <div className="space-y-3.5 sm:space-y-4">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="space-y-3 rounded-[24px] border border-[var(--border)] bg-[var(--bg-card)] p-5"
                >
                  <div className="h-3 w-24 animate-pulse rounded-full bg-[var(--bg-raised)]" />
                  <div className="h-10 animate-pulse rounded-2xl bg-[var(--bg-raised)]" />
                  <div className="h-36 animate-pulse rounded-2xl bg-[var(--bg-raised)]" />
                </div>
              ))}
            </div>
            <div className="space-y-3.5 sm:space-y-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="space-y-3 rounded-[24px] border border-[var(--border)] bg-[var(--bg-card)] p-5"
                >
                  <div className="h-3 w-20 animate-pulse rounded-full bg-[var(--bg-raised)]" />
                  <div className="h-8 animate-pulse rounded-2xl bg-[var(--bg-raised)]" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <main className="min-h-[calc(100dvh-3.75rem)] py-8">
        <div className="mx-auto max-w-2xl px-4 sm:px-6">
          <FormStatusMessage message={loadError} />
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => router.back()}
              className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-[var(--border)] px-5 text-sm font-medium text-[var(--text-secondary)] transition-colors duration-200 hover:border-[var(--text-muted)] hover:text-[var(--text-primary)] active:scale-95"
            >
              <ArrowLeftIcon size={15} weight="bold" aria-hidden />
              Geri Dön
            </button>
            <button
              type="button"
              onClick={() => router.push("/notes")}
              className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-[var(--gold)] px-5 text-sm font-semibold text-[var(--text-on-accent)] transition duration-300 ease-out-expo hover:-translate-y-0.5 hover:bg-[var(--gold-light)] active:scale-95"
            >
              <NotebookIcon size={15} weight="bold" aria-hidden />
              Notlarıma Git
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100dvh-3.75rem)] py-4 pb-36 sm:py-6 sm:pb-32 lg:pt-8 lg:pb-28">
      <div className="mx-auto max-w-6xl px-3 sm:px-6">
        {/* LAYOUT: shared editorial masthead — status badges + back link live in the action slot */}
        <PageHeader
          index="✎"
          eyebrow="Not"
          title={
            <>
              Notu <Em>Düzenle</Em>
            </>
          }
          description={title ? <span className="line-clamp-1">{title}</span> : undefined}
          actions={
            <>
              {isDirty && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-2/30 bg-accent-2/10 px-2.5 py-1 text-[12px] font-medium text-[var(--accent-2)]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-2)]" />
                  Kaydedilmedi
                </span>
              )}
              <button
                type="button"
                onClick={() => router.push(`/category/${encodeURIComponent(originalCategory)}`)}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] px-4 text-[13px] font-medium whitespace-nowrap text-[var(--text-secondary)] transition-colors duration-200 ease-out-expo hover:border-[var(--text-primary)] hover:text-[var(--text-primary)] active:scale-95"
              >
                <ArrowLeftIcon size={12} weight="bold" />
                {originalCategory ? getCategoryLabel(originalCategory) : "Geri"}
              </button>
            </>
          }
        />

        {submitError && (
          <div className="mb-4">
            <FormStatusMessage message={submitError} />
          </div>
        )}

        {/* LAYOUT: the /new-post form without the search — fields and writing left, the note's
            print + tags right (below on phones) */}
        <form
          onSubmit={(event) => event.preventDefault()}
          className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]"
        >
          <div className="min-w-0 space-y-4">
            <div className={composerCard}>
              <ChoicePills
                id="ep-category"
                label="Kategori"
                value={category}
                options={FIXED_CATEGORIES.map((cat) => ({
                  value: cat,
                  label: getCategoryLabel(cat),
                  icon: <CategoryIcon category={cat} />,
                }))}
                onChange={handleCategoryChange}
              />
            </div>
            <NoteFields
              idPrefix="ep"
              category={category}
              title={title}
              status={status}
              rating={rating}
              externalRating={externalRating}
              creator={creator}
              years={years}
              lat={lat}
              lng={lng}
              locationLabel={locationLabel}
              invalidFields={invalidFields}
              onTitleChange={setTitle}
              onStatusChange={setStatus}
              onRatingChange={setRating}
              onCreatorChange={setCreator}
              onYearsChange={setYears}
              onPlaceSelect={handlePlaceSelect}
            />
            <WritingCard
              idPrefix="ep"
              content={content}
              hint="Kaydedince notunda hemen güncellenir."
              invalid={invalidFields.has("content")}
              supportsSpoiler={supportsSpoiler}
              hasSpoiler={hasSpoiler}
              onContentChange={handleContentChange}
              onSpoilerChange={setHasSpoiler}
            />
          </div>

          <aside className="min-w-0 space-y-4 lg:sticky lg:top-24">
            <CoverCard
              idPrefix="ep"
              image={image}
              imagePosition={imagePosition}
              title={title}
              category={category}
              years={years}
              rating={rating}
              onImageChange={setImage}
            />
            <TagsCard
              tags={tags}
              category={category}
              onTagsChange={setTags}
              onPendingChange={handlePendingTagChange}
            />
          </aside>
        </form>
      </div>

      {/* LAYOUT: floating glass pill action bar (matches /new-post) — context left, cancel/save right */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 px-3 pb-3 sm:px-5 sm:pb-5">
        <div className="pointer-events-auto mx-auto flex max-w-[1080px] items-center justify-between gap-3 rounded-full border border-[var(--border)] bg-[var(--header-glass)] p-2 backdrop-blur-xl sm:pl-5">
          <div className="hidden min-w-0 sm:block">
            <p className="truncate text-sm font-medium text-[var(--text-primary)] sm:max-w-xs">
              {title.trim() || "Başlıksız Not"}
            </p>
            <p className="text-[12.5px] text-[var(--text-muted)]">
              {isDirty ? "Kaydedilmemiş değişiklikler var" : "Değişiklik yok"}
            </p>
          </div>
          <div className="flex w-full shrink-0 items-center gap-1 sm:w-auto sm:gap-1.5">
            <button
              type="button"
              onClick={goBack}
              className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-full px-3.5 text-sm font-medium text-[var(--text-secondary)] transition-colors duration-200 ease-out-expo hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)] active:scale-95 sm:px-3.5"
            >
              <XIcon size={14} weight="bold" aria-hidden />
              İptal
            </button>
            <button
              type="button"
              onClick={doSubmit}
              title="Ctrl + Enter"
              disabled={isSubmitting || (!isDirty && !hasPendingTag)}
              className="ml-auto flex cursor-pointer items-center gap-2 rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-[var(--text-on-accent)] transition duration-200 ease-out-expo hover:bg-accent-dark active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 sm:px-5"
            >
              {isSubmitting ? (
                <>
                  <svg className="h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                  Kaydediliyor...
                </>
              ) : (
                <>
                  <CheckIcon size={16} weight="bold" aria-hidden />
                  <span className="sm:hidden">Kaydet</span>
                  <span className="hidden sm:inline">Değişiklikleri Kaydet</span>
                </>
              )}
            </button>
          </div>
        </div>
        <div className="sm:hidden" style={{ height: "env(safe-area-inset-bottom, 0px)" }} />
      </div>
    </main>
  );
}
