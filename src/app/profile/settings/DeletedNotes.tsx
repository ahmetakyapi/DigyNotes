"use client";

/*
  LAYOUT: one pill in the settings row; it opens the shared dialog with the deleted notes —
  cover, title and category left, "Geri Al" right — so a delete can be undone long after
  the toast is gone.
*/
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  CaretDownIcon,
  CircleNotchIcon,
  ClockCounterClockwiseIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { Dialog } from "@/components/ui/Dialog";
import { Em } from "@/components/ui/PageHeader";
import { ResilientImage } from "@/components/ResilientImage";
import { getCategoryLabel } from "@/lib/categories";
import { getClientErrorMessage, requestJson } from "@/lib/client-api";
import { getPostImageSrc } from "@/lib/post-image";
import type { Post } from "@/types";

type Page = { items: Post[]; nextCursor: string | null };

export function DeletedNotes() {
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState<Post[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [loadingMore, setLoadingMore] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);

  const fetchPage = (after: string | null) =>
    requestJson<Page>(
      `/api/posts?paginate=1&deleted=1&limit=24${after ? `&cursor=${encodeURIComponent(after)}` : ""}`,
      undefined,
      "Silinen notlar yüklenemedi."
    );

  const load = async () => {
    setStatus("loading");
    try {
      const page = await fetchPage(null);
      setNotes(page.items);
      setCursor(page.nextCursor);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  };

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const page = await fetchPage(cursor);
      setNotes((prev) => [...prev, ...page.items]);
      setCursor(page.nextCursor);
    } catch (error) {
      toast.error(getClientErrorMessage(error, "Silinen notlar yüklenemedi."));
    } finally {
      setLoadingMore(false);
    }
  };

  const restore = async (note: Post) => {
    setRestoringId(note.id);
    try {
      await requestJson(
        `/api/posts/${note.id}/actions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "restore" }),
        },
        "Not geri getirilemedi."
      );
      setNotes((prev) => prev.filter((item) => item.id !== note.id));
      toast.success("Not geri geldi");
    } catch (error) {
      toast.error(getClientErrorMessage(error, "Not geri getirilemedi. Tekrar dene."));
    } finally {
      setRestoringId(null);
    }
  };

  // Every note on the page was restored (or hidden by the server): show the next page.
  useEffect(() => {
    if (open && status === "ready" && notes.length === 0 && cursor && !loadingMore) void loadMore();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, status, notes.length, cursor]);

  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          void load();
        }}
        className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-[var(--border)] px-5 text-sm font-semibold text-[var(--text-primary)] transition-colors duration-200 hover:border-[var(--text-muted)] active:scale-95"
      >
        <TrashIcon size={17} weight="duotone" aria-hidden />
        Silinen Notları Gör
      </button>

      <Dialog
        open={open}
        onClose={close}
        closeLabel="Silinen notları kapat"
        size="md"
        tone="warm"
        icon={<ClockCounterClockwiseIcon size={30} weight="duotone" />}
        title={
          <>
            Silinen <Em>Notlar</Em>
          </>
        }
        description="Geri aldığın not, etiketleri ve yorumlarıyla eski yerine döner."
      >
        {status === "loading" && (
          <div className="space-y-2" aria-busy>
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-[76px] animate-pulse rounded-2xl bg-[var(--bg-raised)]" />
            ))}
          </div>
        )}
        {status === "error" && (
          <p role="alert" className="py-6 text-center text-sm text-[var(--text-secondary)]">
            Silinen notlar yüklenemedi. Pencereyi kapatıp tekrar dene.
          </p>
        )}
        {status === "ready" && notes.length === 0 && !cursor && (
          <p className="rounded-2xl border border-dashed border-[var(--border)] px-4 py-8 text-center text-sm text-[var(--text-secondary)]">
            Silinen notun yok.
          </p>
        )}
        {status === "ready" && notes.length > 0 && (
          <ul className="space-y-2">
            {notes.map((note) => (
              <li
                key={note.id}
                className="flex items-center gap-3.5 rounded-2xl border border-[var(--border)] bg-[var(--bg-raised)] p-2.5"
              >
                <span className="relative block h-14 w-10 shrink-0 overflow-hidden rounded-[10px]">
                  <ResilientImage
                    src={getPostImageSrc(note.image, note.category)}
                    alt=""
                    fill
                    variant="tall"
                    sizes="40px"
                    className="object-cover"
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14.5px] font-semibold text-[var(--text-primary)]">
                    {note.title || "Başlıksız Not"}
                  </span>
                  <span className="mt-0.5 block text-[12.5px] text-[var(--text-muted)]">
                    {getCategoryLabel(note.category)}
                    {note.isDraft ? " · Taslak" : ""}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => void restore(note)}
                  disabled={restoringId !== null}
                  aria-label={`Geri Al: ${note.title || "Başlıksız Not"}`}
                  className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-accent px-4 text-[13px] font-semibold text-[var(--text-on-accent)] transition-colors hover:bg-[var(--gold-light)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {restoringId === note.id ? (
                    <CircleNotchIcon size={14} weight="bold" className="animate-spin" aria-hidden />
                  ) : (
                    <ClockCounterClockwiseIcon size={14} weight="bold" aria-hidden />
                  )}
                  Geri Al
                </button>
              </li>
            ))}
          </ul>
        )}
        {status === "ready" && cursor && (
          <div className="mt-4 flex justify-center">
            <button
              type="button"
              onClick={() => void loadMore()}
              disabled={loadingMore}
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-[var(--border)] px-4 text-[13px] font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--text-muted)] hover:text-[var(--text-primary)] disabled:opacity-60"
            >
              <CaretDownIcon size={14} weight="bold" aria-hidden />
              {loadingMore ? "Yükleniyor..." : "Daha Fazla Yükle"}
            </button>
          </div>
        )}
      </Dialog>
    </>
  );
}
