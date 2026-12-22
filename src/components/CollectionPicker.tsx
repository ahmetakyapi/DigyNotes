"use client";

/*
  LAYOUT: "Koleksiyona Ekle" pill on the owner's note. Opens a dialog with the note's cover on
  top, one row per collection (cover · name · count · check) that adds or removes on tap, and
  a line to start a new collection with this note already in it.
*/
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  ArrowClockwiseIcon,
  CheckIcon,
  CircleNotchIcon,
  PlusIcon,
  StackIcon,
} from "@phosphor-icons/react";
import type { Collection } from "@/types";
import { Dialog, DialogCovers, dialogButton } from "@/components/ui/Dialog";
import { Em } from "@/components/ui/PageHeader";
import { ResilientImage } from "@/components/ResilientImage";
import { getClientErrorMessage, isAuthenticationError, requestJson } from "@/lib/client-api";
import { formatDisplayTitle } from "@/lib/display-text";
import { getPostImageSrc } from "@/lib/post-image";

const JSON_HEADERS = { "Content-Type": "application/json" };

export function CollectionPicker({
  postId,
  title,
  cover,
}: {
  readonly postId: string;
  readonly title: string;
  readonly cover: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [collections, setCollections] = useState<Collection[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");

  useEffect(() => {
    if (!open) return;
    let active = true;
    setFailed(false);
    requestJson<Collection[]>("/api/collections", undefined, "Koleksiyonlar alınamadı.")
      .then((data) => active && setCollections(data))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [open, attempt]);

  const handleError = (error: unknown, fallback: string) => {
    toast.error(getClientErrorMessage(error, fallback));
    if (isAuthenticationError(error)) router.push("/login");
  };

  const toggle = async (collection: Collection) => {
    if (pendingId) return;
    const included = collection.posts.some((post) => post.id === postId);
    setPendingId(collection.id);
    try {
      const updated = await requestJson<Collection>(
        `/api/collections/${collection.id}/posts`,
        {
          method: included ? "DELETE" : "POST",
          headers: JSON_HEADERS,
          body: JSON.stringify({ postId }),
        },
        "Koleksiyon güncellenemedi."
      );
      // In place: a row that jumps to the top under the finger invites a wrong second tap.
      setCollections(
        (list) => list?.map((item) => (item.id === updated.id ? updated : item)) ?? null
      );
    } catch (error) {
      handleError(error, "Koleksiyon güncellenemedi.");
    } finally {
      setPendingId(null);
    }
  };

  const create = async (event: FormEvent) => {
    event.preventDefault();
    const name = newTitle.trim();
    if (!name || pendingId || (!collections && !failed)) return;
    setPendingId("new");
    try {
      const created = await requestJson<Collection>(
        "/api/collections",
        {
          method: "POST",
          headers: JSON_HEADERS,
          body: JSON.stringify({ title: name, postIds: [postId] }),
        },
        "Koleksiyon oluşturulamadı."
      );
      if (collections) setCollections([created, ...collections]);
      // The list never arrived: ask again, the new one is in it.
      else setAttempt((value) => value + 1);
      setNewTitle("");
      toast.success("Koleksiyon oluşturuldu, not içinde");
    } catch (error) {
      handleError(error, "Koleksiyon oluşturulamadı.");
    } finally {
      setPendingId(null);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--surface-strong-border)] bg-[var(--surface-strong)] px-3.5 text-[13px] font-semibold whitespace-nowrap text-[var(--text-secondary)] transition-colors duration-200 hover:border-accent/40 hover:text-[var(--gold)] focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-hidden active:scale-95"
      >
        <StackIcon size={15} weight="bold" aria-hidden />
        Koleksiyona Ekle
      </button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        icon={<StackIcon size={18} weight="fill" />}
        visual={<DialogCovers sources={[cover]} />}
        title={
          <>
            Koleksiyona <Em>Ekle</Em>
          </>
        }
        description={
          <>
            <strong className="font-semibold text-[var(--text-primary)]">{title}</strong> hangi
            koleksiyonlarda dursun?
          </>
        }
        footer={
          <div className="flex">
            <button type="button" onClick={() => setOpen(false)} className={dialogButton.accent}>
              <CheckIcon size={16} weight="bold" aria-hidden /> Tamam
            </button>
          </div>
        }
      >
        <form onSubmit={create} className="flex items-center gap-2">
          <input
            value={newTitle}
            onChange={(event) => setNewTitle(event.target.value)}
            maxLength={80}
            placeholder="Yeni koleksiyon adı"
            aria-label="Yeni koleksiyon adı"
            className="h-11 min-w-0 flex-1 rounded-full border border-[var(--border)] bg-[var(--bg-base)] px-4 text-[16px] text-[var(--text-primary)] outline-hidden transition-colors duration-200 placeholder:text-[var(--text-muted)] focus:border-accent focus:ring-3 focus:ring-accent/15 sm:text-sm"
          />
          <button
            type="submit"
            disabled={!newTitle.trim() || pendingId !== null || (!collections && !failed)}
            className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-raised)] px-4 text-[13px] font-semibold text-[var(--text-primary)] transition-colors duration-200 hover:border-accent/40 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <PlusIcon size={14} weight="bold" aria-hidden />
            Oluştur
          </button>
        </form>

        <div className="mt-4" aria-live="polite">
          {failed ? (
            <div className="flex flex-col items-center gap-3 py-4 text-center">
              <p className="text-sm text-[var(--text-muted)]">Koleksiyonların yüklenemedi.</p>
              <button
                type="button"
                onClick={() => setAttempt((value) => value + 1)}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] px-4 text-[13px] font-medium text-[var(--text-primary)]"
              >
                <ArrowClockwiseIcon size={14} weight="bold" aria-hidden />
                Tekrar Dene
              </button>
            </div>
          ) : !collections ? (
            <div className="space-y-2" role="status" aria-label="Koleksiyonlar yükleniyor">
              {[0, 1].map((item) => (
                <div
                  key={item}
                  className="h-[68px] animate-pulse rounded-2xl bg-[var(--bg-raised)]"
                />
              ))}
            </div>
          ) : collections.length === 0 ? (
            <p className="py-3 text-center text-sm text-[var(--text-muted)]">
              Henüz koleksiyonun yok. Yukarıya bir ad yaz, ilki bu notla başlasın.
            </p>
          ) : (
            <ul className="space-y-2">
              {collections.map((collection) => {
                const included = collection.posts.some((post) => post.id === postId);
                const first = collection.posts[0];
                return (
                  <li key={collection.id}>
                    <button
                      type="button"
                      onClick={() => void toggle(collection)}
                      aria-pressed={included}
                      aria-busy={pendingId === collection.id}
                      className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl border p-2 pr-3.5 text-left transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-hidden ${
                        included
                          ? "border-accent/45 bg-accent/10"
                          : "border-[var(--border)] bg-[var(--bg-raised)] hover:border-[var(--text-faint)]"
                      }`}
                    >
                      <span className="relative flex h-[52px] w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-muted)]">
                        {first ? (
                          <ResilientImage
                            src={getPostImageSrc(first.image, first.category)}
                            alt=""
                            fill
                            variant="tall"
                            sizes="36px"
                            className="object-cover"
                          />
                        ) : (
                          <StackIcon size={16} weight="duotone" aria-hidden />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14.5px] font-semibold text-[var(--text-primary)]">
                          {formatDisplayTitle(collection.title)}
                        </span>
                        <span className="block text-[12.5px] text-[var(--text-muted)]">
                          {collection.postCount} not
                        </span>
                      </span>
                      <span
                        aria-hidden
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border ${
                          included
                            ? "border-accent bg-accent text-[var(--text-on-accent)]"
                            : "border-[var(--border)] text-[var(--text-muted)]"
                        }`}
                      >
                        {pendingId === collection.id ? (
                          <CircleNotchIcon size={13} weight="bold" className="animate-spin" />
                        ) : included ? (
                          <CheckIcon size={13} weight="bold" />
                        ) : (
                          <PlusIcon size={13} weight="bold" />
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Dialog>
    </>
  );
}
