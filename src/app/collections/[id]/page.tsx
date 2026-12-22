"use client";

import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import toast from "react-hot-toast";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowLeftIcon,
  CaretDownIcon,
  CheckIcon,
  LinkSimpleIcon,
  MagnifyingGlassIcon,
  MinusIcon,
  NotePencilIcon,
  PencilSimpleIcon,
  PlusIcon,
  StackIcon,
  TrashIcon,
  XIcon,
} from "@phosphor-icons/react";
import { Collection, Post } from "@/types";
import { getClientErrorMessage, isAuthenticationError, requestJson } from "@/lib/client-api";
import { StatusBadge } from "@/components/StatusBadge";
import { NoteTile } from "@/components/NoteTile";
import { getCategoryLabel } from "@/lib/categories";
import { formatDisplayName, formatDisplaySentence, formatDisplayTitle } from "@/lib/display-text";
import { getPostImageSrc } from "@/lib/post-image";
import { TILE_GRID, tileSpan } from "@/lib/tile-grid";
import { foldSearchText } from "@/lib/text";
import { ResilientImage } from "@/components/ResilientImage";
import { PageHeader, Em } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmModal } from "@/components/ConfirmModal";
import { Dialog, DialogCovers, dialogButton } from "@/components/ui/Dialog";
import { formatNoteDate } from "@/lib/note-date";

const EASE = [0.16, 1, 0.3, 1] as const;

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function CollectionDetailPage({
  params: paramsPromise,
}: {
  params: Promise<{ id: string }>;
}) {
  // Next 16: a page's params arrive as a Promise; client pages unwrap it with `use`.
  const params = use(paramsPromise);
  const router = useRouter();
  const { status } = useSession();
  const reduceMotion = useReducedMotion();
  const [collection, setCollection] = useState<Collection | null>(null);
  const [isOwner, setIsOwner] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [allPosts, setAllPosts] = useState<Post[] | null>(null);
  const [postsFailed, setPostsFailed] = useState(false);
  const [postsAttempt, setPostsAttempt] = useState(0);
  const [postQuery, setPostQuery] = useState("");
  const [collectionQuery, setCollectionQuery] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [panel, setPanel] = useState<"edit" | "add" | null>(null);
  const [pendingPostId, setPendingPostId] = useState<string | null>(null);
  const [visibleAvailableCount, setVisibleAvailableCount] = useState(12);
  const [isCopyingLink, setIsCopyingLink] = useState(false);

  useEffect(() => {
    fetch(`/api/collections/${params.id}`)
      .then(async (res) => {
        if (!res.ok) {
          setNotFound(true);
          setLoading(false);
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (!data) return;
        setCollection(data.collection);
        setIsOwner(Boolean(data.isOwner));
        setTitle(data.collection.title);
        setDescription(data.collection.description ?? "");
        setLoading(false);
      })
      .catch(() => {
        setNotFound(true);
        setLoading(false);
      });
  }, [params.id]);

  useEffect(() => {
    if (!isOwner || status !== "authenticated") {
      return;
    }

    setPostsFailed(false);
    requestJson<Post[]>("/api/posts", undefined, "Notların alınamadı.")
      .then(setAllPosts)
      .catch(() => setPostsFailed(true));
  }, [isOwner, status, postsAttempt]);

  const availablePosts = useMemo(() => {
    const existingIds = new Set(collection?.posts.map((post) => post.id) ?? []);
    const query = foldSearchText(postQuery.trim());

    return (allPosts ?? []).filter((post) => {
      if (existingIds.has(post.id)) return false;
      if (!query) return true;

      return foldSearchText(
        [
          post.title,
          post.creator ?? "",
          post.category,
          getCategoryLabel(post.category),
          post.excerpt,
        ].join(" ")
      ).includes(query);
    });
  }, [allPosts, collection?.posts, postQuery]);

  const filteredCollectionPosts = useMemo(() => {
    const posts = collection?.posts ?? [];
    const query = foldSearchText(collectionQuery.trim());
    if (!query) return posts;

    return posts.filter((post) =>
      foldSearchText(
        [
          post.title,
          post.creator ?? "",
          post.category,
          getCategoryLabel(post.category),
          post.excerpt,
        ].join(" ")
      ).includes(query)
    );
  }, [collection?.posts, collectionQuery]);

  const hasUnsavedChanges = Boolean(
    collection &&
    (title.trim() !== collection.title || description.trim() !== (collection.description ?? ""))
  );

  useEffect(() => {
    setVisibleAvailableCount(12);
  }, [postQuery]);

  const syncCollection = (next: Collection | null) => {
    if (!next) return;
    // Not the form: an answer that arrives while the edit dialog is open must not wipe it.
    setCollection(next);
  };

  // The form always starts from the stored text.
  const openEdit = () => {
    setTitle(collection?.title ?? "");
    setDescription(collection?.description ?? "");
    setPanel("edit");
  };

  const closeEdit = () => setPanel(null);

  const saveCollection = async () => {
    if (!collection) return;

    setIsSaving(true);
    try {
      const data = await requestJson<Collection>(
        `/api/collections/${collection.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: title.trim(),
            description: description.trim(),
          }),
        },
        "Koleksiyon güncellenemedi."
      );

      syncCollection(data);
      setPanel(null);
      toast.success("Koleksiyon güncellendi");
    } catch (error) {
      toast.error(getClientErrorMessage(error, "Koleksiyon güncellenemedi."));
      if (isAuthenticationError(error)) {
        router.push("/login");
      }
    } finally {
      setIsSaving(false);
    }
  };

  const copyCollectionLink = async () => {
    if (typeof window === "undefined") return;

    setIsCopyingLink(true);
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Koleksiyon bağlantısı kopyalandı");
    } catch {
      toast.error("Bağlantı kopyalanamadı");
    } finally {
      setIsCopyingLink(false);
    }
  };

  const deleteCollection = async () => {
    if (!collection) return;
    setIsDeleting(true);
    try {
      await requestJson<{ success: boolean }>(
        `/api/collections/${collection.id}`,
        { method: "DELETE" },
        "Koleksiyon silinemedi."
      );
      toast.success("Koleksiyon silindi");
      router.push("/collections");
    } catch (error) {
      toast.error(getClientErrorMessage(error, "Koleksiyon silinemedi."));
      if (isAuthenticationError(error)) {
        router.push("/login");
      }
      setConfirmingDelete(false);
    } finally {
      setIsDeleting(false);
    }
  };

  const mutatePost = async (postId: string, method: "POST" | "DELETE") => {
    if (!collection) return;

    setPendingPostId(postId);
    try {
      const data = await requestJson<Collection>(
        `/api/collections/${collection.id}/posts`,
        {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ postId }),
        },
        "Koleksiyon güncellenemedi."
      );

      syncCollection(data);
      toast.success(method === "POST" ? "Not koleksiyona eklendi" : "Not koleksiyondan çıkarıldı");
    } catch (error) {
      toast.error(getClientErrorMessage(error, "Koleksiyon güncellenemedi."));
      if (isAuthenticationError(error)) {
        router.push("/login");
      }
    } finally {
      setPendingPostId(null);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-4 h-3 w-40 animate-pulse rounded-full bg-[var(--bg-card)]" />
        <div className="mb-10 h-16 w-2/3 animate-pulse rounded-[22px] bg-[var(--bg-card)]" />
        <div className="h-40 animate-pulse rounded-[24px] border border-[var(--border)] bg-[var(--bg-card)]" />
      </main>
    );
  }

  if (notFound || !collection) {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-3xl items-center justify-center px-4">
        <div className="w-full">
          <EmptyState
            icon={<StackIcon size={22} weight="duotone" />}
            title={
              <>
                Koleksiyon <Em>Bulunamadı</Em>
              </>
            }
            description="Bu koleksiyon silinmiş olabilir ya da görme iznin olmayabilir."
            primary={{ label: "Koleksiyonlara Dön", href: "/collections" }}
          />
        </div>
      </main>
    );
  }

  const ghostPill =
    "inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] px-4 text-[13px] font-medium text-[var(--text-secondary)] transition-colors duration-200 hover:border-[var(--text-faint)] hover:text-[var(--text-primary)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50";
  const inputCls =
    "w-full border border-[var(--border)] bg-[var(--bg-base)] text-[16px] text-[var(--text-primary)] placeholder-[var(--text-faint)] outline-hidden transition-colors duration-200 focus:border-accent focus:ring-3 focus:ring-accent/15 sm:text-sm";

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <PageHeader
        index="11"
        eyebrow="Koleksiyon"
        title={<>{formatDisplayTitle(collection.title)}</>}
        description={
          <>
            {collection.description && (
              <span className="block">{formatDisplaySentence(collection.description)}</span>
            )}
            <span className="mt-3 block text-[12.5px] font-medium text-[var(--text-muted)]">
              Güncellendi {formatDate(collection.updatedAt)}
              {collection.owner && (
                <>
                  {" · "}
                  {collection.owner.username ? (
                    <Link
                      href={`/profile/${collection.owner.username}`}
                      className="text-[var(--text-primary)] underline decoration-[var(--text-faint)] underline-offset-4 transition-colors duration-200 hover:text-[var(--gold)]"
                    >
                      {collection.owner.name}
                    </Link>
                  ) : (
                    collection.owner.name
                  )}
                </>
              )}
            </span>
          </>
        }
        stats={[{ value: collection.postCount, label: "Not" }]}
        actions={
          <>
            {isOwner && (
              <>
                <button
                  type="button"
                  onClick={() => setPanel("add")}
                  aria-haspopup="dialog"
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-accent px-4 text-[13px] font-semibold text-[var(--text-on-accent)] transition-colors duration-200 hover:bg-[var(--gold-light)] active:scale-95"
                >
                  <PlusIcon size={13} weight="bold" aria-hidden />
                  Not Ekle
                </button>
                <button
                  type="button"
                  onClick={openEdit}
                  aria-haspopup="dialog"
                  className={ghostPill}
                >
                  <PencilSimpleIcon size={13} weight="bold" aria-hidden />
                  Düzenle
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => void copyCollectionLink()}
              disabled={isCopyingLink}
              aria-label="Bağlantıyı Kopyala"
              className={ghostPill}
            >
              <LinkSimpleIcon size={12} weight="bold" />
              <span className="hidden sm:inline">
                {isCopyingLink ? "Kopyalanıyor..." : "Bağlantıyı Kopyala"}
              </span>
            </button>
            <Link href="/collections" aria-label="Tüm Koleksiyonlar" className={ghostPill}>
              <ArrowLeftIcon size={12} weight="bold" />
              <span className="hidden sm:inline">Tüm Koleksiyonlar</span>
            </Link>
          </>
        }
      />

      {/* LAYOUT: Collection contents — heading + mono count left, search pill right; 1/2/3 col card grid. */}
      <section>
        <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-2xl font-extrabold tracking-[-0.03em] text-[var(--text-primary)]">
              Koleksiyondaki <Em>Notlar</Em>
            </h2>
            {collectionQuery.trim() && (
              <p
                role="status"
                className="mt-1.5 text-[12.5px] font-medium text-[var(--text-muted)]"
              >
                {collection.postCount} notun {filteredCollectionPosts.length} tanesi
              </p>
            )}
          </div>
          {collection.posts.length > 0 && (
            <div className="flex w-full flex-col gap-2 lg:max-w-sm">
              <label className="relative block">
                <MagnifyingGlassIcon
                  size={14}
                  weight="bold"
                  className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[var(--text-muted)]"
                />
                <input
                  value={collectionQuery}
                  onChange={(event) => setCollectionQuery(event.target.value)}
                  placeholder="Koleksiyon içinde ara..."
                  className={`h-10 rounded-full pr-4 pl-10 ${inputCls}`}
                />
              </label>
              {collectionQuery.trim() && (
                <button
                  type="button"
                  onClick={() => setCollectionQuery("")}
                  className="cursor-pointer self-end text-xs font-medium text-[var(--gold)] transition-colors duration-200 hover:text-[var(--gold-light)]"
                >
                  Aramayı Temizle
                </button>
              )}
            </div>
          )}
        </div>

        {collection.posts.length === 0 ? (
          <EmptyState
            icon={<StackIcon size={22} weight="duotone" />}
            title={
              <>
                Bu Koleksiyon Henüz <Em>Boş</Em>
              </>
            }
            description={
              isOwner
                ? "İlk notunu ekle, kapakları burada dizilsin."
                : "Bu koleksiyonda henüz not yok."
            }
            primary={isOwner ? { label: "Not Ekle", onClick: () => setPanel("add") } : undefined}
          />
        ) : filteredCollectionPosts.length === 0 ? (
          <EmptyState
            compact
            icon={<MagnifyingGlassIcon size={22} weight="duotone" />}
            title={
              <>
                Aramana Uyan <Em>Not</Em> Yok
              </>
            }
            description="Bu koleksiyonda aramana uyan not yok."
            primary={{ label: "Aramayı Temizle", onClick: () => setCollectionQuery("") }}
          />
        ) : (
          <div className={TILE_GRID}>
            {filteredCollectionPosts.map((post, i) => (
              <motion.div
                key={post.id}
                initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, ease: EASE, delay: Math.min(i, 8) * 0.05 }}
                className={`h-full ${tileSpan(i, filteredCollectionPosts.length)}`}
              >
                <NoteTile
                  post={post}
                  footer={
                    <span className="text-[12.5px] font-medium text-[var(--text-muted)]">
                      {formatNoteDate(post.date)}
                    </span>
                  }
                  action={
                    isOwner ? (
                      <button
                        type="button"
                        onClick={() => mutatePost(post.id, "DELETE")}
                        disabled={pendingPostId === post.id}
                        aria-label={`${formatDisplayTitle(post.title)} notunu koleksiyondan çıkar`}
                        title="Koleksiyondan Çıkar"
                        className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-ink/70 text-[var(--media-text-primary)] transition-colors duration-200 hover:border-[var(--danger)] hover:text-[var(--danger-light)] focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-hidden active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <MinusIcon size={14} weight="bold" aria-hidden />
                      </button>
                    ) : undefined
                  }
                />
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {isOwner && (
        <Dialog
          open={panel === "edit"}
          onClose={closeEdit}
          busy={isSaving}
          size="md"
          icon={<PencilSimpleIcon size={30} weight="duotone" />}
          title={
            <>
              Koleksiyonu <Em>Düzenle</Em>
            </>
          }
          footer={
            <div className="flex gap-3">
              <button
                type="button"
                onClick={closeEdit}
                disabled={isSaving}
                className={dialogButton.quiet}
              >
                <XIcon size={16} weight="bold" aria-hidden />
                Vazgeç
              </button>
              <button
                type="button"
                onClick={() => void saveCollection()}
                disabled={isSaving || !hasUnsavedChanges || title.trim() === ""}
                className={dialogButton.accent}
              >
                <CheckIcon size={16} weight="bold" aria-hidden />
                {isSaving ? "Kaydediliyor..." : "Kaydet"}
              </button>
            </div>
          }
        >
          <div className="grid gap-4">
            <label className="block">
              <span className="mb-2 flex items-center justify-between text-[12.5px] font-medium text-[var(--text-muted)]">
                Başlık
                <span className="text-[var(--text-muted)]">{title.length}/80</span>
              </span>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={80}
                className={`h-11 rounded-full px-4 ${inputCls}`}
              />
            </label>
            <label className="block">
              <span className="mb-2 flex items-center justify-between text-[12.5px] font-medium text-[var(--text-muted)]">
                Açıklama
                <span className="text-[var(--text-muted)]">{description.length}/400</span>
              </span>
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                rows={4}
                maxLength={400}
                className={`rounded-[18px] px-4 py-2.5 ${inputCls}`}
              />
            </label>
          </div>
          <button
            type="button"
            onClick={() => {
              closeEdit();
              setConfirmingDelete(true);
            }}
            className="mt-4 inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-[var(--danger)] transition-colors duration-200 hover:bg-danger/10"
          >
            <TrashIcon size={14} weight="bold" aria-hidden />
            Koleksiyonu Sil
          </button>
        </Dialog>
      )}

      {isOwner && (
        <Dialog
          open={panel === "add"}
          onClose={() => setPanel(null)}
          size="lg"
          icon={<NotePencilIcon size={30} weight="duotone" />}
          title={
            <>
              Koleksiyona <Em>Not</Em> Ekle
            </>
          }
          description="Kendi notlarından seç, eklediklerin hemen koleksiyona girer."
          footer={
            <div className="flex">
              <button type="button" onClick={() => setPanel(null)} className={dialogButton.accent}>
                <CheckIcon size={16} weight="bold" aria-hidden /> Tamam
              </button>
            </div>
          }
        >
          <div className="mb-4">
            <div className="w-full">
              <label className="relative block">
                <MagnifyingGlassIcon
                  size={14}
                  weight="bold"
                  className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[var(--text-muted)]"
                />
                <input
                  value={postQuery}
                  onChange={(event) => setPostQuery(event.target.value)}
                  placeholder="Eklemek için not ara..."
                  className={`h-10 rounded-full pr-4 pl-10 ${inputCls}`}
                />
              </label>
              <div className="mt-2 flex items-center justify-between">
                <p className="text-[12.5px] font-medium text-[var(--text-muted)]">
                  {allPosts ? `${availablePosts.length} uygun not` : ""}
                </p>
                {postQuery.trim() && (
                  <button
                    type="button"
                    onClick={() => setPostQuery("")}
                    className="cursor-pointer text-xs font-medium text-[var(--gold)] transition-colors duration-200 hover:text-[var(--gold-light)]"
                  >
                    Aramayı Temizle
                  </button>
                )}
              </div>
            </div>
          </div>
          {postsFailed ? (
            <EmptyState
              compact
              icon={<NotePencilIcon size={22} weight="duotone" />}
              title={
                <>
                  Notların <Em>Yüklenemedi</Em>
                </>
              }
              description="Bağlantını kontrol edip tekrar dene."
              primary={{
                label: "Tekrar Dene",
                onClick: () => setPostsAttempt((value) => value + 1),
              }}
            />
          ) : !allPosts ? (
            <div className="space-y-2.5" role="status" aria-label="Notların yükleniyor">
              {[0, 1, 2].map((item) => (
                <div
                  key={item}
                  className="h-[102px] animate-pulse rounded-[22px] bg-[var(--bg-raised)]"
                />
              ))}
            </div>
          ) : availablePosts.length === 0 ? (
            <EmptyState
              compact
              icon={<NotePencilIcon size={22} weight="duotone" />}
              title={
                postQuery.trim() ? (
                  <>
                    Aramana Uyan <Em>Not</Em> Yok
                  </>
                ) : (
                  <>
                    Eklenecek Yeni <Em>Not</Em> Yok
                  </>
                )
              }
              description={
                postQuery.trim()
                  ? "Aramana uyan, eklenebilecek bir not bulamadık."
                  : "Tüm notların zaten bu koleksiyonda. Yeni bir not yazıp ekleyebilirsin."
              }
              primary={
                postQuery.trim()
                  ? { label: "Aramayı Temizle", onClick: () => setPostQuery("") }
                  : { label: "Yeni Not Yaz", href: "/new-post" }
              }
            />
          ) : (
            <>
              <div className="grid gap-2.5">
                {availablePosts.slice(0, visibleAvailableCount).map((post) => (
                  <div
                    key={post.id}
                    className="flex items-center gap-4 rounded-[22px] border border-[var(--border)] bg-[var(--bg-raised)] p-2.5 transition-colors duration-300 hover:border-[var(--text-faint)]"
                  >
                    <div className="relative h-20 w-14 shrink-0 overflow-hidden rounded-[14px]">
                      <ResilientImage
                        src={getPostImageSrc(post.image, post.category)}
                        alt={formatDisplayTitle(post.title)}
                        fill
                        sizes="96px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[12px] font-medium text-[var(--text-muted)]">
                          {getCategoryLabel(post.category)}
                        </span>
                        {post.status && <StatusBadge status={post.status} tone="surface" />}
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-sm font-bold tracking-[-0.01em] text-[var(--text-primary)]">
                        {formatDisplayTitle(post.title)}
                      </p>
                      {post.creator && (
                        <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                          {formatDisplayName(post.creator)}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => mutatePost(post.id, "POST")}
                      disabled={pendingPostId === post.id}
                      aria-label="Koleksiyona ekle"
                      className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-accent/35 bg-accent/10 px-3.5 text-[13px] font-semibold text-accent transition duration-300 hover:bg-accent/20 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <PlusIcon size={12} weight="bold" />
                      {pendingPostId === post.id ? "Ekleniyor..." : "Ekle"}
                    </button>
                  </div>
                ))}
              </div>

              {availablePosts.length > visibleAvailableCount && (
                <div className="mt-5 flex justify-center">
                  <button
                    type="button"
                    onClick={() =>
                      setVisibleAvailableCount((count) =>
                        Math.min(count + 12, availablePosts.length)
                      )
                    }
                    className={ghostPill}
                  >
                    <CaretDownIcon size={15} weight="bold" aria-hidden />
                    Daha Fazla Göster
                  </button>
                </div>
              )}
            </>
          )}
        </Dialog>
      )}

      <ConfirmModal
        isOpen={confirmingDelete}
        onClose={() => setConfirmingDelete(false)}
        onConfirm={deleteCollection}
        isLoading={isDeleting}
        title={
          <>
            Koleksiyonu <Em>Sil</Em>
          </>
        }
        visual={
          collection.posts.length > 0 ? (
            <DialogCovers
              sources={collection.posts
                .slice(0, 3)
                .map((post) => getPostImageSrc(post.image, post.category))}
            />
          ) : undefined
        }
        message={
          <>
            <strong className="font-semibold text-[var(--text-primary)]">{collection.title}</strong>{" "}
            silinecek. İçindeki notların yerinde kalır.
          </>
        }
      />
    </main>
  );
}
