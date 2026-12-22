"use client";
import React, { ViewTransition, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { motion } from "motion/react";
import {
  ArchiveIcon,
  HeartIcon,
  PencilSimpleIcon,
  PushPinIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { Post } from "@/types";
import StarRating from "@/components/StarRating";
import { StatusBadge } from "@/components/StatusBadge";
import { ConfirmModal } from "@/components/ConfirmModal";
import { Em } from "@/components/ui/PageHeader";
import { DialogCovers } from "@/components/ui/Dialog";
import TagBadge from "@/components/TagBadge";
import CommunityStatsCard from "@/components/CommunityStatsCard";
import { BookmarkButton } from "@/components/BookmarkButton";
import { ActionTooltip } from "@/components/ActionTooltip";
import ShareButton from "@/components/ShareButton";
import { PostComments } from "@/components/comments/PostComments";
import type { SharePreview } from "@/components/ShareSheet";
import { stripHtml, truncateText } from "@/lib/text";
import { getCategoryLabel, normalizeCategory } from "@/lib/categories";
import { formatRating } from "@/lib/number-format";
import { getExternalRatingMeta } from "@/lib/external-rating";
import { formatDisplayName, formatDisplaySentence, formatDisplayTitle } from "@/lib/display-text";
import { buildOpenStreetMapEmbedUrl, buildOpenStreetMapLink, formatCoordinate } from "@/lib/maps";
import { getPostImageSrc } from "@/lib/post-image";
import { categorySupportsSpoiler, SPOILER_SHARE_TEXT } from "@/lib/post-config";
import { estimateReadingTime, formatReadingTime } from "@/lib/reading-time";
import { addRecentView } from "@/components/RecentlyViewed";
import { ResilientImage } from "@/components/ResilientImage";
import { ReadingProgress } from "@/components/ReadingProgress";
import { NoteToc } from "@/components/NoteToc";
import { noteCoverTransitionName } from "@/lib/view-transitions";
import { getClientErrorMessage, isAuthenticationError, requestJson } from "@/lib/client-api";
import { showUndoToast } from "@/components/undo-toast";
import toast from "react-hot-toast";
import { formatNoteDate } from "@/lib/note-date";

const SPOILER_OVERLAY_STORAGE_KEY = "dn_spoiler_overlay_seen";

/* Credits roll: what the "creator" field means per category. */
const CREATOR_ROLE: Record<string, string> = {
  movies: "Yönetmen",
  series: "Yaratıcı",
  game: "Stüdyo",
  book: "Yazar",
  travel: "Yer",
};

/* Keeps the blurred spoiler body's links out of the tab order. React 18 doesn't know
   `inert` yet and drops a boolean value (with a warning), so it gets the HTML form, an
   empty string; Next's React types already declare it as a boolean, hence the cast. */
const INERT_PROPS = { inert: "" } as unknown as React.HTMLAttributes<HTMLElement>;

interface LikeData {
  count: number;
  liked: boolean;
}

/* Fixed zone: the server (UTC on Vercel) renders this first, and the browser must
   print the same day or hydration fails. */
function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Istanbul",
  });
}

export default function PostDetailClient({
  params,
  initialPost = null,
}: {
  params: { id: string };
  /** The note as the server read it (page.tsx), so the first HTML is the full note. */
  initialPost?: Post | null;
}) {
  const router = useRouter();
  const { data: session } = useSession();
  const currentUserId = (session?.user as { id?: string } | undefined)?.id ?? null;

  const [post, setPost] = useState<Post | null>(initialPost);
  const [loading, setLoading] = useState(!initialPost);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [pinned, setPinned] = useState(Boolean(initialPost?.isPinned));
  const [archived, setArchived] = useState(Boolean(initialPost?.isArchived));
  const [isUpdatingFlags, setIsUpdatingFlags] = useState(false);
  const [communityPosts, setCommunityPosts] = useState<Post[]>([]);
  const [imgOrientation, setImgOrientation] = useState<"portrait" | "landscape" | null>(null);
  const [isSpoilerRevealed, setIsSpoilerRevealed] = useState(false);
  const [hasDismissedSpoilerOverlay, setHasDismissedSpoilerOverlay] = useState(false);

  /* Like state */
  const [likeData, setLikeData] = useState<LikeData>({ count: 0, liked: false });
  const [likesLoaded, setLikesLoaded] = useState(false);
  const [isLiking, setIsLiking] = useState(false);

  const [interactionMessage, setInteractionMessage] = useState<{
    tone: "like" | "comment";
    text: string;
  } | null>(null);
  const interactionTimerRef = useRef<number | null>(null);
  const articleRef = useRef<HTMLElement | null>(null);

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
      setImgOrientation(img.naturalHeight > img.naturalWidth ? "portrait" : "landscape");
    }
  };

  /* Still refreshed on mount: the router cache can replay a server-rendered note from
     before an edit. A failed refresh keeps the server copy; only a 404 clears it. */
  useEffect(() => {
    fetch(`/api/posts/${params.id}`)
      .then((r) => (r.ok ? r.json() : r.status === 404 ? null : undefined))
      .then((data: Post | null | undefined) => {
        if (data !== undefined) {
          setPost(data);
          setPinned(Boolean(data?.isPinned));
          setArchived(Boolean(data?.isArchived));
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [params.id]);

  // Son görüntülenen notlara ekle
  useEffect(() => {
    if (post) {
      addRecentView({
        id: post.id,
        title: post.title,
        category: post.category,
        image: post.image,
        rating: post.rating,
      });
    }
  }, [post]);

  useEffect(() => {
    if (!post?.title) return;
    fetch(`/api/posts/related?title=${encodeURIComponent(post.title)}&excludePostId=${post.id}`)
      .then((r) => (r.ok ? r.json() : []))
      .then(setCommunityPosts)
      .catch(() => {});
  }, [post?.title, post?.id]);

  /* Fetch likes. The like button waits for it: a toggle sent before the real state is
     known could flip a like the reader already has, or be overwritten mid-flight. */
  useEffect(() => {
    setLikesLoaded(false);
    fetch(`/api/posts/${params.id}/likes`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => data && setLikeData(data))
      .catch(() => {})
      .finally(() => setLikesLoaded(true));
  }, [params.id]);

  /* Owners are the ones who share: when they open a shareable note, quietly render its
     share card so WhatsApp's image request becomes a CDN hit instead of a cold
     multi-second render (chat apps drop slow previews). Same URL as og:image. */
  useEffect(() => {
    if (!post || !currentUserId || post.user?.id !== currentUserId) return;
    if (post.isDraft || post.user?.isPublic === false) return;
    const url = `/posts/${post.id}/opengraph-image?v=${new Date(post.updatedAt).getTime().toString(36)}`;
    const warm = () => {
      fetch(url, { priority: "low" } as RequestInit).catch(() => {});
    };
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void) => number })
      .requestIdleCallback;
    if (idle) idle(warm);
    else setTimeout(warm, 1500);
  }, [post, currentUserId]);

  useEffect(() => {
    return () => {
      if (interactionTimerRef.current) {
        window.clearTimeout(interactionTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setIsSpoilerRevealed(false);
    setHasDismissedSpoilerOverlay(false);

    if (typeof window === "undefined") return;

    try {
      const seenItems = JSON.parse(
        window.sessionStorage.getItem(SPOILER_OVERLAY_STORAGE_KEY) ?? "[]"
      ) as string[];

      if (Array.isArray(seenItems) && seenItems.includes(params.id)) {
        setHasDismissedSpoilerOverlay(true);
      }
    } catch {
      setHasDismissedSpoilerOverlay(false);
    }
  }, [params.id]);

  const markSpoilerOverlayDismissed = () => {
    if (hasDismissedSpoilerOverlay || typeof window === "undefined") return;

    setHasDismissedSpoilerOverlay(true);

    try {
      const seenItems = JSON.parse(
        window.sessionStorage.getItem(SPOILER_OVERLAY_STORAGE_KEY) ?? "[]"
      ) as string[];
      const nextItems = Array.isArray(seenItems) ? seenItems : [];

      if (!nextItems.includes(params.id)) {
        window.sessionStorage.setItem(
          SPOILER_OVERLAY_STORAGE_KEY,
          JSON.stringify([...nextItems, params.id])
        );
      }
    } catch {
      // noop
    }
  };

  const showInteractionMessage = (tone: "like" | "comment", text: string) => {
    setInteractionMessage({ tone, text });
    if (interactionTimerRef.current) {
      window.clearTimeout(interactionTimerRef.current);
    }
    interactionTimerRef.current = window.setTimeout(() => {
      setInteractionMessage(null);
    }, 2600);
  };

  const restoreDeletedNote = async () => {
    try {
      await requestJson<{ success: boolean }>(
        `/api/posts/${params.id}/actions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "restore" }),
        },
        "Not geri alınamadı."
      );
      router.push(`/posts/${params.id}`);
      router.refresh();
    } catch (error) {
      toast.error(getClientErrorMessage(error, "Not geri alınamadı."));
    }
  };

  const handleConfirmDelete = async () => {
    if (isDeleting) return;
    setIsDeleting(true);
    try {
      await requestJson<{ success: boolean }>(
        `/api/posts/${params.id}`,
        { method: "DELETE" },
        "Not silinemedi."
      );
      setIsModalOpen(false);
      // Deleting is soft: the owner can take it back from the toast. Restoring is owner-only,
      // so an admin who deleted someone else's note gets the plain message.
      if (isOwnPost) showUndoToast("Not silindi", () => void restoreDeletedNote(), "note-undo");
      else toast.success("Not silindi");
      router.push("/notes");
    } catch (error) {
      toast.error(getClientErrorMessage(error, "Not silinemedi."));
      if (isAuthenticationError(error)) {
        router.push("/login");
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const toggleLike = async () => {
    if (!currentUserId) {
      toast.error("Beğenmek için giriş yapman gerekiyor.");
      router.push("/login");
      return;
    }
    if (isLiking || !likesLoaded) return;
    setIsLiking(true);
    // Optimistic update
    setLikeData((prev) => ({
      count: prev.liked ? prev.count - 1 : prev.count + 1,
      liked: !prev.liked,
    }));
    try {
      const data = await requestJson<LikeData>(
        `/api/posts/${params.id}/likes`,
        { method: "POST" },
        "Beğeni güncellenemedi."
      );
      setLikeData(data);
      showInteractionMessage("like", data.liked ? "Beğeni kaydedildi" : "Beğeni kaldırıldı");
    } catch (error) {
      setLikeData((prev) => ({
        count: prev.liked ? prev.count - 1 : prev.count + 1,
        liked: !prev.liked,
      }));
      toast.error(getClientErrorMessage(error, "Beğeni güncellenemedi."));
      if (isAuthenticationError(error)) {
        router.push("/login");
      }
    } finally {
      setIsLiking(false);
    }
  };

  /* Pin / archive. One request at a time; the flag flips only after the server confirms. */
  const runPostAction = async (
    action: "pin" | "unpin" | "archive" | "unarchive",
    apply: () => void,
    successMessage: string,
    fallbackMessage: string
  ) => {
    if (!post || isUpdatingFlags) return;
    setIsUpdatingFlags(true);
    try {
      await requestJson<{ success: boolean }>(
        `/api/posts/${post.id}/actions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action }),
        },
        fallbackMessage
      );
      apply();
      toast.success(successMessage);
    } catch (error) {
      toast.error(getClientErrorMessage(error, fallbackMessage));
      if (isAuthenticationError(error)) {
        router.push("/login");
      }
    } finally {
      setIsUpdatingFlags(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg-base)]">
        <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-8 lg:px-16">
          <div className="mb-3 flex items-center gap-2">
            <div className="h-3 w-12 animate-pulse rounded-sm bg-[var(--bg-raised)]" />
            <div className="h-3 w-2 animate-pulse rounded-sm bg-[var(--bg-raised)]" />
            <div className="h-3 w-16 animate-pulse rounded-sm bg-[var(--bg-raised)]" />
            <div className="h-3 w-2 animate-pulse rounded-sm bg-[var(--bg-raised)]" />
            <div className="h-3 w-32 animate-pulse rounded-sm bg-[var(--bg-raised)]" />
          </div>
          <div
            className="w-full animate-pulse rounded-2xl bg-[var(--bg-raised)]"
            style={{ height: "60vh", minHeight: 420 }}
          />
        </div>
        <div className="mx-auto max-w-3xl space-y-4 px-4 py-10 sm:px-6">
          <div className="h-8 w-3/4 animate-pulse rounded-lg bg-[var(--bg-raised)]" />
          <div className="h-4 w-full animate-pulse rounded-sm bg-[var(--bg-raised)]" />
          <div className="h-4 w-5/6 animate-pulse rounded-sm bg-[var(--bg-raised)]" />
          <div className="h-4 w-4/5 animate-pulse rounded-sm bg-[var(--bg-raised)]" />
        </div>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-danger/20 bg-danger/10">
            <svg
              className="h-7 w-7 text-danger/60"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <p className="mb-1 font-medium text-danger">İçerik bulunamadı</p>
          <Link
            href="/notes"
            className="text-xs text-[var(--text-muted)] transition-colors hover:text-[var(--gold)]"
          >
            ← Notlara dön
          </Link>
        </div>
      </div>
    );
  }

  const isOwnPost = !!currentUserId && currentUserId === post.user?.id;
  const supportsSpoiler = categorySupportsSpoiler(post.category);
  const categorySlug = normalizeCategory(post.category);
  const categoryLabel = getCategoryLabel(post.category);
  const displayTitle = formatDisplayTitle(post.title);
  const displayCreator = formatDisplayName(post.creator);
  const displayExcerpt = formatDisplaySentence(post.excerpt);

  /* Share sheet preview: the same JPEG card and description line the server puts in the
     page's og:image / og:description, so the sheet shows exactly what the chat will. */
  const shareLead = [
    post.user?.name,
    post.rating > 0 ? `★ ${post.rating.toFixed(1).replace(".", ",")}/5` : null,
    post.status,
  ]
    .filter(Boolean)
    .join(" · ");
  const shareText =
    supportsSpoiler && post.hasSpoiler
      ? SPOILER_SHARE_TEXT
      : stripHtml(post.excerpt || post.content || "").trim();
  const sharePreview: SharePreview = {
    image: `/posts/${post.id}/opengraph-image?v=${new Date(post.updatedAt).getTime().toString(36)}`,
    description: truncateText(shareText ? `${shareLead} — ${shareText}` : shareLead, 160),
    warning: post.isDraft
      ? "Bu not taslak. Bağlantıyı açan kişi notu göremez; önce yayınlaman gerekiyor."
      : isOwnPost && post.user?.isPublic === false
        ? "Profilin gizli olduğu için bağlantıyı açan kişi notu göremez, önizlemede de “Bu Not Gizli” yazar. Profil Ayarları'ndan profilini herkese açık yapabilirsin."
        : undefined,
  };
  const createdLabel = formatDate(post.createdAt);
  const authorProfileHref = post.user?.username ? `/profile/${post.user.username}` : null;
  const tagCount = post.tags?.length ?? 0;
  const shouldBlurSpoiler = Boolean(supportsSpoiler && post.hasSpoiler && !isSpoilerRevealed);
  const shouldShowSpoilerOverlay = shouldBlurSpoiler && !hasDismissedSpoilerOverlay;
  const readingMinutes = post.content ? estimateReadingTime(post.content) : 0;
  const creditRows: { label: string; value: string }[] = [
    post.creator ? { label: CREATOR_ROLE[categorySlug] ?? "Yapan", value: displayCreator } : null,
    post.years ? { label: categorySlug === "travel" ? "Gidiş" : "Yıl", value: post.years } : null,
    { label: "Tür", value: categoryLabel },
    post.rating > 0 ? { label: "Puanım", value: `${formatRating(post.rating)} / 5` } : null,
    post.externalRating && post.externalRating > 0
      ? {
          label: getExternalRatingMeta(categorySlug).source,
          value: `${post.externalRating.toFixed(1).replace(".", ",")} / ${getExternalRatingMeta(categorySlug).scale}`,
        }
      : null,
    post.date ? { label: "Not Tarihi", value: formatNoteDate(post.date) } : null,
    post.user?.name ? { label: "Notu Yazan", value: post.user.name } : null,
  ].filter((row): row is { label: string; value: string } => row !== null);

  return (
    <main className="relative min-h-screen overflow-x-clip bg-[var(--bg-base)]">
      {/* ─── Ambient light ───
          The cover, blurred once and faded out downwards, spills past the hero card into
          the page like a projector's glow. One static layer (painted once, never
          animated), so the blur costs nothing while scrolling. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[85vh] overflow-hidden [mask-image:linear-gradient(180deg,black_0%,black_35%,transparent_100%)]"
      >
        <ResilientImage
          src={getPostImageSrc(post.image, post.category)}
          alt=""
          fill
          sizes="64px"
          className="scale-110 object-cover opacity-[0.28] blur-[90px] saturate-[1.4] [html.light_&]:opacity-[0.22]"
          priority
        />
      </div>

      {/* ─── Hero Image ─── */}
      <div className="relative mx-auto max-w-6xl px-4 pt-4 sm:px-6 lg:px-16">
        {/* Breadcrumb */}
        <nav className="mb-4 flex items-center gap-2 text-[12.5px] font-medium text-[var(--text-muted)]">
          {/* /notes and /category/* are the viewer's own private lists: only the owner's
              breadcrumb leads there; everyone else goes back to the author. */}
          {isOwnPost ? (
            <>
              <Link href="/notes" className="transition-colors hover:text-[var(--gold)]">
                Notlar
              </Link>
              <span aria-hidden>›</span>
              <Link
                href={`/category/${encodeURIComponent(categorySlug)}`}
                className="transition-colors hover:text-[var(--gold)]"
              >
                {categoryLabel}
              </Link>
            </>
          ) : (
            <>
              {authorProfileHref ? (
                <Link
                  href={authorProfileHref}
                  className="transition-colors hover:text-[var(--gold)]"
                >
                  {post.user?.name || `@${post.user?.username}`}
                </Link>
              ) : (
                <Link href="/discover" className="transition-colors hover:text-[var(--gold)]">
                  Keşfet
                </Link>
              )}
              <span aria-hidden>›</span>
              <span>{categoryLabel}</span>
            </>
          )}
          <span aria-hidden>›</span>
          <span className="max-w-[180px] truncate text-[var(--text-secondary)] sm:max-w-xs">
            {displayTitle.length > 35 ? displayTitle.slice(0, 35) + "…" : displayTitle}
          </span>
        </nav>

        <div
          className="dn-hero-scope relative w-full overflow-hidden rounded-[32px] border border-[var(--border-subtle)] bg-ink shadow-[var(--shadow-deep)]"
          /* One height for every cover: the orientation is only known after the image
             loads, and resizing the hero then would shift the page below it. */
          style={{ height: "60vh", minHeight: 420 }}
        >
          {/* Picture layers sink and dim as the hero scrolls out (CSS view timeline). */}
          <ViewTransition name={noteCoverTransitionName(post.id)} share="dn-cover">
            <div className="dn-hero-sink absolute inset-0 origin-top">
              {/* Blur backdrop */}
              {imgOrientation !== "landscape" && (
                <ResilientImage
                  src={getPostImageSrc(post.image, post.category)}
                  alt=""
                  fill
                  aria-hidden
                  className="scale-125 object-cover opacity-60 blur-3xl saturate-150"
                  priority
                />
              )}
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(135deg, var(--media-panel-sheen) 0%, transparent 58%, var(--media-panel-sheen) 100%)",
                }}
              />
              {/* Portrait covers become a framed print on the blurred light: centred
                  above the title on phones, standing on the right from md. Landscape
                  covers keep filling the card. The orientation is known after load, so
                  the card's height never changes. */}
              <div
                className={
                  imgOrientation === "portrait"
                    ? "absolute top-16 left-1/2 aspect-[2/3] h-[44%] -translate-x-1/2 overflow-hidden rounded-[18px] border border-white/15 shadow-[var(--media-glow)] md:top-1/2 md:right-[6%] md:left-auto md:h-[72%] md:translate-x-0 md:-translate-y-1/2"
                    : "absolute inset-0"
                }
              >
                <ResilientImage
                  src={getPostImageSrc(post.image, post.category)}
                  alt={displayTitle}
                  fill
                  sizes={imgOrientation === "portrait" ? "(max-width: 768px) 40vw, 320px" : "100vw"}
                  className="object-cover"
                  onLoad={handleImageLoad}
                  priority
                />
              </div>
            </div>
          </ViewTransition>
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, var(--media-overlay-soft) 0%, var(--media-overlay-mid) 56%, var(--media-overlay-strong) 100%)",
            }}
          />

          {/* Top controls */}
          <div className="absolute top-0 right-0 left-0 flex items-center justify-between px-4 pt-4 sm:px-5">
            {isOwnPost && (
              <>
                {/* Sol grup: Sabitle + Arşivle */}
                <div className="flex items-center gap-2">
                  <button
                    aria-label={pinned ? "Sabitlendi, sabitlemeyi kaldır" : "Sabitle"}
                    onClick={() => {
                      const nextPinned = !pinned;
                      void runPostAction(
                        nextPinned ? "pin" : "unpin",
                        () => setPinned(nextPinned),
                        nextPinned
                          ? "Not sabitlendi, notlarının en üstünde duracak"
                          : "Sabitleme kaldırıldı",
                        "Sabitleme değiştirilemedi. Tekrar dene."
                      );
                    }}
                    disabled={isUpdatingFlags}
                    className={`flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full border px-3 py-2.5 text-xs font-semibold backdrop-blur-md transition duration-200 active:scale-95 disabled:opacity-50 sm:px-3.5 sm:py-2 ${
                      pinned
                        ? "border-accent-dark bg-accent-dark text-[var(--text-on-accent)] shadow-[0_2px_10px_rgb(var(--gold-rgb)/0.3)]"
                        : "shadow-xs hover:border-[var(--media-control-hover-border)] hover:bg-[var(--media-control-hover-bg)] hover:text-[var(--gold)]"
                    }`}
                    style={
                      pinned
                        ? undefined
                        : {
                            borderColor: "var(--media-control-border)",
                            background: "var(--media-control-bg)",
                            color: "var(--media-control-text)",
                          }
                    }
                  >
                    <PushPinIcon
                      size={13}
                      weight={pinned ? "fill" : "regular"}
                      className={`transition-transform duration-200 ${pinned ? "rotate-0" : "-rotate-45"}`}
                    />
                    <span className="hidden sm:inline">{pinned ? "Sabitlendi" : "Sabitle"}</span>
                  </button>
                  <button
                    aria-label={archived ? "Arşivden çıkar" : "Arşivle"}
                    onClick={() => {
                      const nextArchived = !archived;
                      void runPostAction(
                        nextArchived ? "archive" : "unarchive",
                        () => setArchived(nextArchived),
                        nextArchived ? "Arşivlendi" : "Arşivden çıkarıldı",
                        "Arşiv durumu değiştirilemedi. Tekrar dene."
                      );
                    }}
                    disabled={isUpdatingFlags}
                    className={`flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full border px-3 py-2.5 text-xs font-semibold shadow-xs backdrop-blur-md transition duration-200 active:scale-95 disabled:opacity-50 sm:px-3.5 sm:py-2 ${
                      archived
                        ? "border-accent-2 bg-accent-2 text-[var(--text-on-accent)] shadow-[0_2px_10px_rgb(var(--accent-2-rgb)/0.3)]"
                        : "hover:border-[var(--media-control-hover-border)] hover:bg-[var(--media-control-hover-bg)] hover:text-[var(--gold)]"
                    }`}
                    style={
                      archived
                        ? undefined
                        : {
                            borderColor: "var(--media-control-border)",
                            background: "var(--media-control-bg)",
                            color: "var(--media-control-text)",
                          }
                    }
                  >
                    <ArchiveIcon size={13} weight={archived ? "fill" : "regular"} />
                    <span className="hidden sm:inline">{archived ? "Arşivde" : "Arşivle"}</span>
                  </button>
                </div>

                {/* Sağ grup: Paylaş + Düzenle + Sil */}
                <div className="flex items-center gap-2">
                  <ShareButton
                    title={post.title}
                    text={`${post.title} — DigyNotes`}
                    label="Paylaş"
                    preview={sharePreview}
                    className="font-semibold shadow-xs hover:border-[var(--media-control-hover-border)] hover:bg-[var(--media-control-hover-bg)] hover:text-[var(--gold)]"
                    style={{
                      borderColor: "var(--media-control-border)",
                      background: "var(--media-control-bg)",
                      color: "var(--media-control-text)",
                    }}
                  />
                  <Link
                    aria-label="Notu düzenle"
                    href={`/posts/${post.id}/edit`}
                    className="flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full border px-3 py-2.5 text-xs font-semibold shadow-xs backdrop-blur-md transition duration-200 hover:border-[var(--media-control-hover-border)] hover:bg-[var(--media-control-hover-bg)] hover:text-[var(--gold)] active:scale-95 sm:px-3.5 sm:py-2"
                    style={{
                      borderColor: "var(--media-control-border)",
                      background: "var(--media-control-bg)",
                      color: "var(--media-control-text)",
                    }}
                  >
                    <PencilSimpleIcon size={13} weight="fill" />{" "}
                    <span className="hidden sm:inline">Düzenle</span>
                  </Link>
                  <button
                    aria-label="Notu sil"
                    onClick={() => setIsModalOpen(true)}
                    disabled={isDeleting}
                    className="flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full border px-3 py-2.5 text-xs font-semibold shadow-xs backdrop-blur-md transition duration-200 hover:border-[var(--danger)] hover:text-[var(--danger-light)] active:scale-95 disabled:opacity-40 sm:px-3.5 sm:py-2"
                    style={{
                      borderColor: "var(--media-control-border)",
                      background: "var(--media-control-bg)",
                      color: "var(--media-control-text)",
                    }}
                  >
                    <TrashIcon size={13} weight="fill" />{" "}
                    <span className="hidden sm:inline">Sil</span>
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Overlaid title + meta */}
          <div className="absolute right-0 bottom-0 left-0 px-5 pb-7 sm:px-10 sm:pb-10">
            <div className="dn-hero-lift max-w-3xl md:max-w-[52%] lg:max-w-[62%]">
              <div className="dn-fade-in mb-4 flex flex-wrap items-center gap-2 [--dn-rise-delay:60ms]">
                <span className="inline-block rounded-full bg-[var(--media-accent)] px-2.5 py-0.5 text-[12px] font-medium text-ink">
                  {categoryLabel}
                </span>
                {post.status && <StatusBadge status={post.status} />}
                {supportsSpoiler && post.hasSpoiler && (
                  <span className="inline-flex items-center rounded-full border border-danger/25 bg-danger/12 px-2 py-0.5 text-[12px] font-semibold text-[#ffb2b2]">
                    Spoiler
                  </span>
                )}
              </div>
              <h1 className="dn-display mb-4 text-[44px] leading-[0.9] tracking-[-0.02em] text-[var(--media-text-primary)] italic sm:text-6xl sm:leading-none lg:text-[88px]">
                <span className="dn-rise-mask">
                  <span className="dn-rise block [--dn-rise-delay:120ms]">{displayTitle}</span>
                </span>
              </h1>
              {/* Meta: every item carries its own leading dot; the row is shifted left by one
                  dot and clipped, so a line never starts or ends on a stray separator. */}
              <div className="dn-fade-in overflow-hidden text-sm text-[var(--media-text-secondary)] [--dn-rise-delay:380ms]">
                <div className="-ml-5 flex flex-wrap items-center gap-y-2 [&>*]:inline-flex [&>*]:items-center [&>*]:whitespace-nowrap [&>*]:before:w-5 [&>*]:before:shrink-0 [&>*]:before:text-center [&>*]:before:text-[var(--media-text-secondary)] [&>*]:before:opacity-50 [&>*]:before:content-['•']">
                  {post.creator && <span>{displayCreator}</span>}
                  {post.years && <span>{post.years}</span>}
                  {post.rating > 0 && (
                    <span className="gap-1.5">
                      <StarRating rating={post.rating} size={13} tone="onMedia" />
                      <span className="text-xs opacity-90">({formatRating(post.rating)}/5)</span>
                    </span>
                  )}
                  {post.externalRating && post.externalRating > 0 && (
                    <span className="gap-1 text-xs font-medium text-[var(--media-accent)]">
                      <svg className="h-3 w-3" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm.31-8.86c-1.77-.45-2.34-.94-2.34-1.67 0-.84.79-1.43 2.1-1.43 1.38 0 1.9.66 1.94 1.64h1.71c-.05-1.34-.87-2.57-2.49-2.97V5H10.9v1.69c-1.51.32-2.72 1.3-2.72 2.81 0 1.79 1.49 2.69 3.66 3.21 1.95.46 2.34 1.15 2.34 1.86 0 .53-.39 1.39-2.1 1.39-1.6 0-2.23-.72-2.32-1.64H8.04c.1 1.7 1.36 2.66 2.86 2.97V19h2.34v-1.67c1.52-.29 2.72-1.16 2.73-2.77-.01-2.2-1.9-2.96-3.66-3.42z" />
                      </svg>
                      {getExternalRatingMeta(categorySlug).source}{" "}
                      <span>
                        {post.externalRating.toFixed(1).replace(".", ",")}
                        <span className="font-normal text-[var(--media-text-secondary)] opacity-90">
                          /{getExternalRatingMeta(categorySlug).scale}
                        </span>
                      </span>
                    </span>
                  )}
                  {post.date && <span className="text-xs">{formatNoteDate(post.date)}</span>}
                  {readingMinutes > 0 && (
                    <span className="text-xs opacity-80">{formatReadingTime(readingMinutes)}</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Content ─── */}
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        {/* Etiketler + Like butonu */}
        <div className="mb-6 flex items-start justify-between gap-4">
          <div className="flex flex-wrap gap-1.5">
            {post.tags &&
              post.tags.length > 0 &&
              post.tags.map((tag) => (
                <TagBadge key={tag.id} tag={tag} href={`/tag/${encodeURIComponent(tag.name)}`} />
              ))}
          </div>

          {/* Like butonu — kendi notuna like yapamaz */}
          {!isOwnPost && (
            <div className="flex shrink-0 items-center gap-2">
              <BookmarkButton postId={post.id} ownerId={post.user?.id} />
              <ShareButton
                title={post.title}
                text={`${post.title} — DigyNotes`}
                size="sm"
                preview={sharePreview}
              />
              <ActionTooltip label={likeData.liked ? "Beğeniyi kaldır" : "Beğen"}>
                <button
                  type="button"
                  onClick={toggleLike}
                  disabled={isLiking || !likesLoaded}
                  aria-label={`${likeData.liked ? "Beğeniyi kaldır" : "Beğen"}, ${likeData.count}`}
                  title={likeData.liked ? "Beğeniyi kaldır" : "Beğen"}
                  className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition duration-200 active:scale-95 disabled:opacity-50 ${
                    likeData.liked
                      ? "border-danger/40 bg-danger/10 text-danger"
                      : "border-[var(--surface-strong-border)] bg-[var(--surface-strong)] text-[var(--text-dim)] hover:border-danger/30 hover:text-danger"
                  }`}
                >
                  <motion.span
                    className="inline-flex"
                    animate={likeData.liked ? { scale: [1, 1.4, 1] } : { scale: 1 }}
                    transition={{ duration: 0.5, type: "spring", stiffness: 600, damping: 15 }}
                  >
                    <HeartIcon size={16} weight={likeData.liked ? "fill" : "regular"} />
                  </motion.span>
                  <span>{likeData.count > 0 ? likeData.count : ""}</span>
                </button>
              </ActionTooltip>
            </div>
          )}

          {/* Kendi notu — sadece like sayısını göster */}
          {isOwnPost && likeData.count > 0 && (
            <div className="flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--surface-strong-border)] px-3 py-1.5 text-sm text-[var(--text-dim)]">
              <HeartIcon size={16} weight="fill" className="text-danger" />
              <span>{likeData.count}</span>
            </div>
          )}
        </div>

        <CommunityStatsCard title={post.title} creator={post.creator} />

        {typeof post.lat === "number" && typeof post.lng === "number" && (
          <section className="mb-6 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-card)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-3">
              <div>
                <p className="text-[12.5px] font-semibold text-[var(--text-muted)]">Konum</p>
                <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                  {displayTitle}
                </p>
              </div>
              <a
                href={buildOpenStreetMapLink(post.lat, post.lng)}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl border border-[var(--border)] bg-[var(--bg-raised)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-accent/35 hover:text-[var(--text-primary)]"
              >
                Haritada Aç
              </a>
            </div>
            <div className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_220px]">
              <iframe
                title={`${displayTitle} harita görünümü`}
                src={buildOpenStreetMapEmbedUrl(post.lat, post.lng)}
                className="h-[260px] w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
              <div className="border-t border-[var(--border)] bg-[var(--bg-raised)] p-4 text-sm lg:border-t-0 lg:border-l">
                <p className="text-[12.5px] font-semibold text-[var(--text-muted)]">Koordinatlar</p>
                <p className="mt-3 text-[var(--text-secondary)]">
                  {formatCoordinate(post.lat)}, {formatCoordinate(post.lng)}
                </p>
                {post.excerpt && (
                  <p className="mt-3 text-xs leading-6 text-[var(--text-muted)]">
                    {displayExcerpt}
                  </p>
                )}
              </div>
            </div>
          </section>
        )}

        {supportsSpoiler && post.hasSpoiler && (
          <div
            className={`mb-5 overflow-hidden rounded-2xl border transition duration-300 ${
              shouldBlurSpoiler
                ? "border-danger/20 bg-gradient-to-r from-danger/[0.06] via-danger/[0.03] to-transparent"
                : "border-accent/20 bg-gradient-to-r from-[var(--gold)]/[0.06] via-[var(--gold)]/[0.03] to-transparent"
            }`}
          >
            <div className="flex items-center gap-3 px-4 py-3">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold transition-colors ${
                  shouldBlurSpoiler
                    ? "border border-danger/25 bg-danger/10 text-[var(--danger)]"
                    : "border border-accent/25 bg-accent/10 text-[var(--gold)]"
                }`}
              >
                {shouldBlurSpoiler ? (
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88"
                    />
                  </svg>
                ) : (
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                    />
                  </svg>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p
                  className={`text-[13px] font-semibold ${shouldBlurSpoiler ? "text-[var(--danger)]" : "text-[var(--gold)]"}`}
                >
                  {shouldBlurSpoiler ? "Spoiler içerik gizlendi" : "İçerik gösteriliyor"}
                </p>
                <p className="mt-0.5 text-[12px] leading-4 text-[var(--text-muted)]">
                  {shouldBlurSpoiler
                    ? "Bu not açık detaylar içerebilir."
                    : "Spoiler içeriği görebiliyorsun."}
                </p>
                <p className="mt-1 text-[12px] leading-4 text-[var(--text-muted)]">
                  Etiketler, kategori ve topluluk bağlamı görünür kalır; yalnızca metin gizlenir.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  markSpoilerOverlayDismissed();
                  setIsSpoilerRevealed((prev) => !prev);
                }}
                className={`shrink-0 rounded-xl px-4 py-2 text-xs font-bold transition duration-200 active:scale-95 ${
                  shouldBlurSpoiler
                    ? "bg-[var(--gold)] text-[var(--text-on-accent)] hover:bg-[var(--gold-light)]"
                    : "border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-accent/30 hover:text-[var(--gold)]"
                }`}
              >
                {shouldBlurSpoiler ? "Spoiler'ı Göster" : "Gizle"}
              </button>
            </div>
          </div>
        )}

        <ReadingProgress enabled={readingMinutes >= 2 && !shouldBlurSpoiler}>
          <div className="relative">
            {/* Sticky note rail in the left margin (xl+ only; needs 3+ headings). */}
            {!shouldBlurSpoiler && (
              /* Left edge = the hero card's left edge: hero max-w-6xl + lg:px-16 vs body
                 max-w-3xl + px-6 puts it 152px left of the text at every xl width. */
              <div className="pointer-events-none absolute inset-y-0 -left-[152px] hidden w-[124px] xl:block">
                <NoteToc articleRef={articleRef} contentKey={post.content} />
              </div>
            )}
            <article
              ref={articleRef}
              {...(shouldBlurSpoiler ? INERT_PROPS : {})}
              aria-hidden={shouldBlurSpoiler}
              className={`dn-article prose prose-base max-w-none transition-[filter,opacity] duration-300 sm:prose-lg prose-headings:font-extrabold prose-headings:tracking-[-0.035em] prose-headings:text-[var(--text-primary)] prose-h2:mt-14 prose-p:leading-[1.85] prose-p:text-[var(--text-secondary)] prose-a:text-[var(--gold)] prose-a:no-underline prose-a:hover:underline prose-blockquote:border-l-[var(--gold)] prose-blockquote:font-[family-name:var(--font-display)] prose-blockquote:text-3xl prose-blockquote:leading-tight prose-blockquote:font-normal prose-blockquote:text-[var(--text-secondary)] prose-blockquote:italic prose-strong:text-[var(--text-primary)] prose-code:rounded-sm prose-code:bg-[var(--bg-raised)] prose-code:px-1 prose-code:text-[var(--gold)] prose-pre:border prose-pre:border-[var(--border)] prose-pre:bg-[var(--bg-raised)] prose-ol:text-[var(--text-secondary)] prose-ul:text-[var(--text-secondary)] prose-li:marker:text-[var(--gold)] ${
                shouldBlurSpoiler ? "pointer-events-none opacity-70 blur-[14px] select-none" : ""
              }`}
            >
              <div dangerouslySetInnerHTML={{ __html: post.content }} />
            </article>
          </div>
        </ReadingProgress>

        {/* ─── Künye ───
            LAYOUT: the note ends like a film's closing credits: an accent end mark, then
            a centred two-column roll (role right-aligned in sans, name left-aligned in
            the serif), split by a hairline gutter. Each row rises in as it scrolls in. */}
        <section aria-labelledby="note-credits" className="mt-16 sm:mt-20">
          <div className="dn-reveal flex items-center gap-4" aria-hidden>
            <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[var(--border)]" />
            <span className="text-[15px] leading-none text-[var(--gold)]">∎</span>
            <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[var(--border)]" />
          </div>
          <h2
            id="note-credits"
            className="dn-display dn-reveal mt-8 text-center text-[30px] leading-none text-[var(--text-primary)] italic sm:text-[34px]"
          >
            Künye
          </h2>
          <dl className="mx-auto mt-8 max-w-md space-y-3.5">
            {creditRows.map((row) => (
              <div
                key={row.label}
                className="dn-reveal grid grid-cols-[1fr_auto_1fr] items-baseline gap-4 [--dn-reveal-y:14px]"
              >
                <dt className="text-right text-[13px] font-medium text-[var(--text-muted)]">
                  {row.label}
                </dt>
                <span aria-hidden className="h-3 w-px self-center bg-[var(--border)]" />
                <dd className="dn-display min-w-0 text-[19px] leading-snug [overflow-wrap:anywhere] text-[var(--text-primary)]">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* ─── Yorumlar ─── */}
        <PostComments
          postId={params.id}
          postAuthorId={post.user?.id ?? null}
          isOwnPost={isOwnPost}
        />

        {/* ─── Başkalarının Notları ─── */}
        {communityPosts.length > 0 && (
          <div className="mt-12 border-t border-[var(--border)] pt-8">
            <div className="mb-4 flex items-center gap-2">
              <svg
                className="h-4 w-4 text-[var(--text-muted)]"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.8}
                  d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"
                />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
              <h2 className="text-sm font-semibold text-[var(--text-secondary)]">
                Bu İçerik Hakkında Diğer Notlar
              </h2>
              <span className="rounded-full bg-[var(--bg-raised)] px-2 py-0.5 text-[12px] text-[var(--text-muted)]">
                {communityPosts.length}
              </span>
            </div>
            <p className="mb-4 text-sm leading-6 text-[var(--text-muted)]">
              Aynı film, dizi, kitap ya da yer için başka kişilerin yazdığı notlar.
            </p>
            <div className="space-y-3">
              {communityPosts.map((cp) => (
                <Link
                  key={cp.id}
                  href={`/posts/${cp.id}`}
                  className="group block rounded-xl border border-[var(--border)] bg-[var(--bg-card)] p-4 transition-colors hover:border-accent/30 hover:bg-[var(--bg-raised)]"
                >
                  <div className="mb-2 flex items-center gap-2">
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/10 text-[12px] font-bold text-[var(--gold)]">
                      {cp.user?.name?.charAt(0)?.toLocaleUpperCase("tr-TR") ?? "?"}
                    </div>
                    <span className="text-xs font-medium text-[var(--text-secondary)]">
                      {cp.user?.name ?? "Kullanıcı"}
                    </span>
                    {cp.rating > 0 && (
                      <span className="ml-auto flex items-center gap-1 text-xs text-[var(--gold)]">
                        <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                        {formatRating(cp.rating)}/5
                      </span>
                    )}
                  </div>
                  <p className="line-clamp-3 text-sm leading-relaxed text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]">
                    {cp.hasSpoiler && categorySupportsSpoiler(cp.category)
                      ? "Spoiler içeriyor; okumak için notu aç."
                      : cp.excerpt}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Alt Navigasyon */}
        <div className="mt-12 border-t border-[var(--border)] pt-6">
          <div className="flex flex-wrap items-center gap-4">
            {isOwnPost && (
              <Link
                href={`/category/${encodeURIComponent(categorySlug)}`}
                className="flex items-center gap-1.5 text-sm text-[var(--text-muted)] transition-colors hover:text-[var(--gold)]"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 19l-7-7 7-7"
                  />
                </svg>
                {categoryLabel}
              </Link>
            )}
            {post.tags?.[0] && (
              <Link
                href={`/tag/${encodeURIComponent(post.tags[0].name)}`}
                className="text-sm text-[var(--text-muted)] transition-colors hover:text-[var(--gold)]"
              >
                #{post.tags[0].name}
              </Link>
            )}
            {authorProfileHref && (
              <Link
                href={authorProfileHref}
                className="text-sm text-[var(--text-muted)] transition-colors hover:text-[var(--gold)]"
              >
                @{post.user?.username}
              </Link>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onConfirm={handleConfirmDelete}
        isLoading={isDeleting}
        title={
          <>
            Notu <Em>Sil</Em>
          </>
        }
        visual={<DialogCovers sources={[getPostImageSrc(post.image, post.category)]} />}
        message={
          <>
            <strong className="font-semibold text-[var(--text-primary)]">{post.title}</strong>{" "}
            {isOwnPost
              ? "listelerinden ve profilinden kalkar. Fikrin değişirse Ayarlar’daki Silinen Notlar’dan geri getirebilirsin."
              : "herkes için kaldırılır."}
          </>
        }
      />
    </main>
  );
}
