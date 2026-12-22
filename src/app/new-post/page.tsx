"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import "react-quill-new/dist/quill.snow.css";
import { getStatusOptions } from "@/components/StatusBadge";
import { FormStatusMessage } from "@/components/FormStatusMessage";
import { PageHeader, Em } from "@/components/ui/PageHeader";
import {
  ArrowLeftIcon,
  CheckIcon,
  FloppyDiskBackIcon,
} from "@phosphor-icons/react";
import { MediaSearch } from "@/components/MediaSearch";
import { ChoicePills } from "@/components/composer/ChoicePills";
import { CategoryIcon } from "@/components/CategoryIcon";
import { CoverCard } from "@/components/composer/CoverCard";
import { NoteFields } from "@/components/composer/NoteFields";
import { TagsCard } from "@/components/composer/TagsCard";
import { WritingCard } from "@/components/composer/WritingCard";
import {
  RestoredDraftBanner,
  focusComposerField,
} from "@/components/composer/composer-utils";
import { showUndoToast } from "@/components/undo-toast";
import { composerCard, composerHint } from "@/components/composer/composer-styles";
import toast from "react-hot-toast";
import {
  FIXED_CATEGORIES,
  getCategoryLabel,
  getCategoryFromSearchTab,
  getSearchTabForCategory,
  isTravelCategory,
  normalizeFixedCategory,
} from "@/lib/categories";
import { ClientApiError, getClientErrorMessage, requestJson } from "@/lib/client-api";
import {
  categorySupportsAutofill,
  categorySupportsSpoiler,
  getPostComposerGuidance,
} from "@/lib/post-config";
import {
  detectImagePosition,
  formatMissingFieldsMessage,
  getMissingPostFields,
  getPostCategoryFormConfig,
  type RequiredPostField,
} from "@/lib/post-form";
import {
  applyTemplateToContent,
  getPostTemplate,
  getTemplateSignature,
  isBlankOrTemplateContent,
  type TemplateUndo,
} from "@/lib/post-templates";
import { mergePendingTagText } from "@/lib/tag-input";
import { escapeHtml, stripHtml } from "@/lib/text";
import { formatRating } from "@/lib/number-format";
import { getExternalRatingMeta } from "@/lib/external-rating";
import { useAutoSave } from "@/hooks/useAutoSave";
import { useSaveShortcut } from "@/hooks/useSaveShortcut";

const FIELD_ELEMENT_IDS: Record<RequiredPostField, string> = {
  title: "np-title",
  category: "np-category",
  content: "np-content",
};

export default function NewPostPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCategory = FIXED_CATEGORIES[0];
  const initialTemplate = getPostTemplate(initialCategory);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<string>(initialCategory);
  const [rating, setRating] = useState(0);
  const [image, setImage] = useState("");
  const [content, setContent] = useState(initialTemplate?.html ?? "");
  const [creator, setCreator] = useState("");
  const [years, setYears] = useState("");
  const [status, setStatus] = useState(getStatusOptions(initialCategory)[0]);
  const [hasSpoiler, setHasSpoiler] = useState(false);
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [locationLabel, setLocationLabel] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [externalRating, setExternalRating] = useState<number | null>(null);
  const [imagePosition, setImagePosition] = useState("center");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [flashFields, setFlashFields] = useState<Set<string>>(new Set());
  const [autofillDone, setAutofillDone] = useState(false);
  /* Set while a template sits in the editor: what "Şablonu Kaldır" restores. The fresh
     composer starts with the category template, so removing it leaves an empty editor. */
  const [templateUndo, setTemplateUndo] = useState<TemplateUndo | null>(
    initialTemplate ? { previousContent: "" } : null
  );
  const [showRequiredErrors, setShowRequiredErrors] = useState(false);
  const [restoredDraftAt, setRestoredDraftAt] = useState<number | null>(null);
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prefillAppliedRef = useRef(false);
  const draftCheckedRef = useRef(false);
  const pendingTagTextRef = useRef("");
  const {
    isReady: draftsReady,
    updateDraft,
    loadDraft,
    clearDraft,
    lastSavedAt,
    saveDraft,
  } = useAutoSave();

  const handlePendingTagChange = useCallback((text: string) => {
    pendingTagTextRef.current = text;
  }, []);

  /* Opened from the PWA "Yeni Not" shortcut or a fresh tab there is no page to go back to. */
  const goBack = useCallback(() => {
    if (window.history.length > 1) router.back();
    else router.push("/notes");
  }, [router]);

  // Taslak yükle (ilk açılışta, oturumdaki kullanıcı belli olunca)
  useEffect(() => {
    if (draftCheckedRef.current || !draftsReady) return;
    draftCheckedRef.current = true;
    // Only content prefill skips the draft; a bare ?category= hint (quick-start tiles) doesn't.
    const hasPrefill = ["title", "creator", "years", "image", "excerpt"].some((key) =>
      searchParams.get(key)?.trim()
    );
    if (hasPrefill) return;

    const draft = loadDraft();
    if (!draft) return;
    prefillAppliedRef.current = true; // a bare ?category= hint must not overwrite the restored draft

    setTitle(draft.title);
    setCategory(draft.category);
    setRating(draft.rating);
    setStatus(draft.status);
    setImage(draft.image);
    setContent(draft.content);
    setCreator(draft.creator);
    setYears(draft.years);
    setHasSpoiler(draft.hasSpoiler);
    setLat(draft.lat);
    setLng(draft.lng);
    setLocationLabel(draft.locationLabel);
    setTags(draft.tags);
    setExternalRating(draft.externalRating);
    setImagePosition(draft.imagePosition);
    setTemplateUndo(isBlankOrTemplateContent(draft.content) ? { previousContent: "" } : null);
    setAutofillDone(false);
    setRestoredDraftAt(draft.savedAt);
  }, [draftsReady, loadDraft, searchParams]);

  /** "Taslağı Sil": forget the stored draft and start over with a fresh composer. */
  const discardDraft = () => {
    // The restore skipped a bare ?category= hint (quick-start tiles); the fresh composer follows it.
    const baseCategory =
      normalizeFixedCategory(searchParams.get("category")?.trim()) ?? initialCategory;
    const baseTemplate = getPostTemplate(baseCategory);
    clearDraft();
    setTitle("");
    setCategory(baseCategory);
    setRating(0);
    setImage("");
    setContent(baseTemplate?.html ?? "");
    setCreator("");
    setYears("");
    setStatus(getStatusOptions(baseCategory)[0]);
    setHasSpoiler(false);
    setLat(null);
    setLng(null);
    setLocationLabel("");
    setTags([]);
    setExternalRating(null);
    setImagePosition("center");
    setSubmitError("");
    setShowRequiredErrors(false);
    setAutofillDone(false);
    setTemplateUndo(baseTemplate ? { previousContent: "" } : null);
    setRestoredDraftAt(null);
    toast.success("Taslak silindi");
  };

  // Her değişiklikte taslağı güncelle
  useEffect(() => {
    /* While a save is running (and after it succeeded, until /notes takes over) late changes
       such as the cover detection must not re-arm the draft that the unmount flush would
       write back; a failed save resets isSubmitting and this runs again. */
    if (isSubmitting) return;
    updateDraft({
      title,
      category,
      rating,
      status,
      image,
      content,
      creator,
      years,
      hasSpoiler,
      lat,
      lng,
      locationLabel,
      tags,
      externalRating,
      imagePosition,
    });
  }, [
    title,
    category,
    rating,
    status,
    image,
    content,
    creator,
    years,
    hasSpoiler,
    lat,
    lng,
    locationLabel,
    tags,
    externalRating,
    imagePosition,
    isSubmitting,
    updateDraft,
  ]);

  useEffect(() => {
    if (!image) return;
    // A slower earlier cover can finish after a newer one; its result is ignored.
    let cancelled = false;
    const timer = setTimeout(() => {
      detectImagePosition(image, (pos) => {
        if (!cancelled) setImagePosition(pos);
      });
    }, 600);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [image]);

  /* Category switch: an empty editor or an untouched template follows the new category;
     anything the user wrote stays. */
  const categoryMemoryRef = useRef(
    new Map<string, { status: string; externalRating: number | null }>()
  );
  const handleCategoryChange = useCallback(
    (nextCategory: string) => {
      if (nextCategory === category) return;
      const swapped = applyTemplateToContent(content, nextCategory, templateUndo);
      if (swapped) {
        setContent(swapped.content);
        setTemplateUndo(swapped.undo);
      }

      // Fields the new category doesn't show keep their value (the save leaves them out), and
      // each category remembers its own status and score: arrow keys pass through every pill.
      categoryMemoryRef.current.set(category, { status, externalRating });
      const remembered = categoryMemoryRef.current.get(nextCategory);
      setCategory(nextCategory);
      setStatus(remembered?.status ?? getStatusOptions(nextCategory)[0]);
      setAutofillDone(false);
      // The score's scale follows the category (TMDB /10 vs Metacritic /5): drop it when that changes.
      if (remembered) setExternalRating(remembered.externalRating);
      else if (
        getExternalRatingMeta(category).source !== getExternalRatingMeta(nextCategory).source
      ) {
        setExternalRating(null);
      }
    },
    [content, templateUndo, category, status, externalRating]
  );

  /** The search excerpt only goes into an editor that holds nothing the user wrote. */
  const canReplaceContentWithExcerpt =
    isBlankOrTemplateContent(content) && !templateUndo?.previousContent;

  const handleApplyTemplate = () => {
    const before = content;
    const beforeUndo = templateUndo;
    const applied = applyTemplateToContent(
      content,
      category,
      isBlankOrTemplateContent(content) ? templateUndo : null,
      { force: true }
    );
    if (!applied) return;
    setContent(applied.content);
    setTemplateUndo(applied.undo);
    showUndoToast(
      isBlankOrTemplateContent(before)
        ? "Şablon eklendi"
        : "Şablon eklendi; yazdıkların saklandı, Şablonu Kaldır ile geri gelir",
      () => {
        setContent(before);
        setTemplateUndo(beforeUndo);
      }
    );
  };

  const handleRemoveTemplate = () => {
    if (!templateUndo) return;
    const before = content;
    const beforeUndo = templateUndo;
    setContent(templateUndo.previousContent);
    setTemplateUndo(null);
    showUndoToast("Şablon kaldırıldı", () => {
      setContent(before);
      setTemplateUndo(beforeUndo);
    });
  };

  const handleMediaSelect = (result: {
    title: string;
    creator: string;
    years: string;
    image: string;
    excerpt: string;
    externalRating?: number | null;
    latitude?: number | null;
    longitude?: number | null;
    locationLabel?: string;
    _tab?: string;
  }) => {
    const isTravelResult = result._tab === "gezi";
    const nextCategory = getCategoryFromSearchTab(result._tab);

    if (nextCategory) {
      handleCategoryChange(nextCategory);
    }

    setTitle(result.title);
    if (!isTravelResult) setCreator(result.creator);
    // A place has no year or cover of its own: only empty fields are filled.
    if (!isTravelResult) setYears(result.years);
    else if (!years) setYears(result.years || new Date().getFullYear().toString());
    if (result.image && !(isTravelResult && image)) setImage(result.image);
    if (result.excerpt && !isTravelResult && canReplaceContentWithExcerpt) {
      setContent(`<p>${escapeHtml(result.excerpt)}</p>`);
      setTemplateUndo(null);
    }
    setExternalRating(result.externalRating ?? null);
    if (isTravelResult) {
      setLat(typeof result.latitude === "number" ? result.latitude : null);
      setLng(typeof result.longitude === "number" ? result.longitude : null);
      setLocationLabel(result.locationLabel ?? "");
    }
    const filled = new Set<string>(["title", "years"]);
    if (!isTravelResult) filled.add("creator");
    if (result.image) filled.add("image");
    if (result._tab) filled.add("category");
    setFlashFields(filled);
    setAutofillDone(true);
    if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    flashTimerRef.current = setTimeout(() => setFlashFields(new Set()), 2000);
  };

  useEffect(() => {
    if (prefillAppliedRef.current) return;

    const prefillTitle = searchParams.get("title")?.trim();
    const prefillCategory = searchParams.get("category")?.trim();
    const prefillCreator = searchParams.get("creator")?.trim();
    const prefillYears = searchParams.get("years")?.trim();
    const prefillImage = searchParams.get("image")?.trim();
    const prefillExcerpt = searchParams.get("excerpt")?.trim();
    const prefillExternalRating = Number.parseFloat(searchParams.get("externalRating") ?? "");
    const hasPrefillData = Boolean(
      prefillTitle ||
      prefillCategory ||
      prefillCreator ||
      prefillYears ||
      prefillImage ||
      prefillExcerpt
    );

    if (!hasPrefillData) return;
    prefillAppliedRef.current = true;

    const nextCategory = normalizeFixedCategory(prefillCategory) ?? category;

    if (nextCategory) {
      handleCategoryChange(nextCategory);
    }

    if (prefillTitle) setTitle(prefillTitle);
    if (prefillCreator && !isTravelCategory(nextCategory)) setCreator(prefillCreator);
    if (prefillYears) setYears(prefillYears);
    if (prefillImage) setImage(prefillImage);
    if (prefillExcerpt && !isTravelCategory(nextCategory) && canReplaceContentWithExcerpt) {
      setContent(`<p>${escapeHtml(prefillExcerpt)}</p>`);
      setTemplateUndo(null);
    }
    if (Number.isFinite(prefillExternalRating)) {
      setExternalRating(prefillExternalRating);
    }
    // A bare ?category= only picks the category, it fills nothing in.
    if (prefillTitle || prefillCreator || prefillYears || prefillImage || prefillExcerpt) {
      setAutofillDone(true);
    }
  }, [category, handleCategoryChange, searchParams, canReplaceContentWithExcerpt]);

  const config = getPostCategoryFormConfig(category);
  const supportsSpoiler = categorySupportsSpoiler(category);
  const supportsAutofill = categorySupportsAutofill(category);
  const lockedSearchTab = getSearchTabForCategory(category) ?? undefined;
  const categoryLabel = getCategoryLabel(category);
  const guidance = getPostComposerGuidance(category);
  const activeTemplate = getPostTemplate(category);
  const plainContent = stripHtml(content).trim();
  const isTemplateActive = Boolean(
    activeTemplate && getTemplateSignature(content) === getTemplateSignature(activeTemplate.html)
  );
  /* "Şablonu Kaldır" while the template is untouched or there is earlier text to bring back;
     once the user has written into a fresh template there is nothing to restore. */
  const templateApplied = Boolean(
    templateUndo && (isBlankOrTemplateContent(content) || templateUndo.previousContent)
  );
  const missingFields = getMissingPostFields({
    title,
    category,
    hasContent: !isBlankOrTemplateContent(content),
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
    const autoExcerpt = plainContent.slice(0, 300);
    setSubmitError("");
    setShowRequiredErrors(false);
    setIsSubmitting(true);
    try {
      await requestJson(
        "/api/posts",
        {
          method: "POST",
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
        "Not kaydedilemedi."
      );
      clearDraft();
      toast.success("Not kaydedildi");
      router.push("/notes"); // the button stays disabled until /notes replaces the composer
    } catch (error) {
      setIsSubmitting(false);
      const message = getClientErrorMessage(error, "Not kaydedilemedi.");
      setSubmitError(message);
      toast.error(message);

      if (error instanceof ClientApiError && error.status === 401) {
        router.push("/login");
      }
    }
  };

  useSaveShortcut(doSubmit, !isSubmitting);

  return (
    <main className="min-h-[calc(100dvh-3.75rem)] pb-32 sm:pb-32">
      <div className="mx-auto max-w-6xl px-3 sm:px-6">
        {/* LAYOUT: shared editorial masthead — draft/autofill badges + back link in the action slot */}
        <PageHeader
          index="+"
          eyebrow="Yeni Not"
          className="pt-6 sm:pt-8"
          title={
            <>
              Yeni <Em>Not</Em> Ekle
            </>
          }
          description="Önce ara, bilgiler kendiliğinden dolsun; sonra aklında kalanı yaz."
          actions={
            <button
              type="button"
              onClick={goBack}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] px-4 text-[13px] font-medium text-[var(--text-secondary)] transition-colors duration-200 ease-out-expo hover:border-[var(--text-primary)] hover:text-[var(--text-primary)] active:scale-95"
            >
              <ArrowLeftIcon size={12} weight="bold" />
              Geri
            </button>
          }
        />

        {restoredDraftAt !== null && (
          <RestoredDraftBanner
            savedAt={restoredDraftAt}
            onDiscard={discardDraft}
            onDismiss={() => setRestoredDraftAt(null)}
          />
        )}

        {submitError && (
          <div className="mb-5">
            <FormStatusMessage message={submitError} />
          </div>
        )}

        {/* LAYOUT: left = category + search, what the note is about, the writing; right = the
            note as it will stand on the shelf + tags (below the writing on phones) */}
        <form
          onSubmit={(event) => event.preventDefault()}
          className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]"
        >
          <div className="min-w-0 space-y-4">
            <div className={`${composerCard} space-y-5`}>
              <ChoicePills
                id="np-category"
                label="Kategori"
                value={category}
                options={FIXED_CATEGORIES.map((cat) => ({
                  value: cat,
                  label: getCategoryLabel(cat),
                  icon: <CategoryIcon category={cat} />,
                }))}
                onChange={handleCategoryChange}
              />
              {supportsAutofill ? (
                <div>
                  <MediaSearch
                    category={category}
                    lockedTab={lockedSearchTab}
                    onSelect={handleMediaSelect}
                  />
                  <p className={composerHint} aria-live="polite">
                    {autofillDone
                      ? "Bilgiler doldu. Aşağıdan istediğini değiştirebilirsin."
                      : "Aramadan da yazabilirsin; başlık ve birkaç cümle yeter."}
                  </p>
                </div>
              ) : (
                <p className={`${composerHint}`}>{guidance.manualHint}</p>
              )}
            </div>

            <NoteFields
              idPrefix="np"
              category={category}
              title={title}
              titlePlaceholder={guidance.titlePlaceholder}
              status={status}
              rating={rating}
              externalRating={externalRating}
              creator={creator}
              years={years}
              lat={lat}
              lng={lng}
              locationLabel={locationLabel}
              flashFields={flashFields}
              invalidFields={invalidFields}
              onTitleChange={setTitle}
              onStatusChange={setStatus}
              onRatingChange={setRating}
              onCreatorChange={setCreator}
              onYearsChange={setYears}
            />

            <WritingCard
              idPrefix="np"
              content={content}
              hint={isTemplateActive ? guidance.contentTemplateHint : guidance.contentHint}
              invalid={invalidFields.has("content")}
              template={
                activeTemplate
                  ? {
                      applied: templateApplied,
                      untouched: isTemplateActive,
                      onApply: handleApplyTemplate,
                      onRemove: handleRemoveTemplate,
                    }
                  : undefined
              }
              supportsSpoiler={supportsSpoiler}
              hasSpoiler={hasSpoiler}
              onContentChange={setContent}
              onSpoilerChange={setHasSpoiler}
            />
          </div>

          <aside className="min-w-0 space-y-4 lg:sticky lg:top-24">
            <CoverCard
              idPrefix="np"
              image={image}
              imagePosition={imagePosition}
              title={title}
              category={category}
              years={years}
              rating={rating}
              flashed={flashFields.has("image")}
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

      {/* LAYOUT: floating glass pill action bar — context left, draft/cancel/save right */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 px-3 pb-3 sm:px-5 sm:pb-5">
        <div className="pointer-events-auto mx-auto flex max-w-[1080px] items-center justify-between gap-3 rounded-full border border-[var(--border)] bg-[var(--header-glass)] p-2 backdrop-blur-xl sm:pl-5">
          <div className="hidden min-w-0 sm:block">
            <p className="truncate text-sm font-medium text-[var(--text-primary)] sm:max-w-xs">
              {title.trim() || "Başlıksız Not"}
            </p>
            <p className="truncate text-[12.5px] text-[var(--text-muted)]">
              {[categoryLabel, status, rating > 0 && `${formatRating(rating)}/5`]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>

          <div className="flex w-full shrink-0 items-center gap-1 sm:w-auto sm:gap-1.5">
            {lastSavedAt && (
              <span className="mr-1 hidden text-[12px] font-medium text-[var(--text-muted)] md:inline">
                Taslak kaydedildi
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                if (saveDraft()) toast.success("Taslak kaydedildi");
                else toast("Taslağa kaydedilecek bir şey yok henüz.");
              }}
              className="gap-2 inline-flex items-center justify-center min-h-10 cursor-pointer rounded-full px-3.5 text-sm font-medium text-[var(--text-secondary)] transition-colors duration-200 ease-out-expo hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)] active:scale-95"
            >
              <FloppyDiskBackIcon size={16} weight="bold" aria-hidden />
              Taslak Kaydet
            </button>
            <button
              type="button"
              onClick={doSubmit}
              title="Ctrl + Enter"
              disabled={isSubmitting}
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
                  Notu Kaydet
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
