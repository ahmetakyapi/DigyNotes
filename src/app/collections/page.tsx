"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import toast from "react-hot-toast";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowLeftIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  StackIcon,
  WarningCircleIcon,
  XIcon,
} from "@phosphor-icons/react";
import CollectionCard from "@/components/CollectionCard";
import { OrganizationGuide } from "@/components/OrganizationGuide";
import { getClientErrorMessage, isAuthenticationError, requestJson } from "@/lib/client-api";
import { foldSearchText } from "@/lib/text";
import { PageHeader, Em } from "@/components/ui/PageHeader";
import { Dialog, dialogButton } from "@/components/ui/Dialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Collection } from "@/types";

const EASE = [0.16, 1, 0.3, 1] as const;

export default function CollectionsPage() {
  const router = useRouter();
  const { status } = useSession();
  const reduceMotion = useReducedMotion();
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [isCreating, setIsCreating] = useState(false);
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [collectionQuery, setCollectionQuery] = useState("");

  useEffect(() => {
    if (status === "unauthenticated") {
      setLoading(false);
      return;
    }

    if (status !== "authenticated") {
      return;
    }

    setLoadError(false);
    fetch("/api/collections")
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status));
        return res.json();
      })
      .then((data) => {
        setCollections(Array.isArray(data) ? data : []);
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

  const createCollection = async () => {
    if (!title.trim()) {
      toast.error("Koleksiyon başlığı gerekli");
      return;
    }

    setIsCreating(true);
    try {
      const data = await requestJson<Collection>(
        "/api/collections",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: title.trim(),
            description: description.trim(),
          }),
        },
        "Koleksiyon oluşturulamadı."
      );

      setCollections((prev) => [data, ...prev]);
      setTitle("");
      setDescription("");
      setCreating(false);
      toast.success("Koleksiyon oluşturuldu");
    } catch (error) {
      toast.error(getClientErrorMessage(error, "Koleksiyon oluşturulamadı."));
      if (isAuthenticationError(error)) {
        router.push("/login");
      }
    } finally {
      setIsCreating(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void createCollection();
  };

  const filteredCollections = useMemo(() => {
    const query = foldSearchText(collectionQuery.trim());
    if (!query) return collections;

    return collections.filter((collection) =>
      foldSearchText(
        [
          collection.title,
          collection.description ?? "",
          ...collection.posts.map((post) => post.title),
        ].join(" ")
      ).includes(query)
    );
  }, [collectionQuery, collections]);

  const totalPostCount = useMemo(
    () => collections.reduce((sum, collection) => sum + collection.postCount, 0),
    [collections]
  );

  if (status === "unauthenticated") {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-3xl items-center justify-center px-4">
        <div className="w-full">
          <EmptyState
            icon={<StackIcon size={22} weight="duotone" />}
            title={
              <>
                Koleksiyonların İçin <Em>Giriş Yap</Em>
              </>
            }
            description="Koleksiyon oluşturup notlarını gruplamak için giriş yapman gerekiyor."
            primary={{ label: "Giriş Yap", href: "/login" }}
          />
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <PageHeader
        index="11"
        eyebrow="Koleksiyonlar"
        title={
          <>
            <Em>Koleksiyonların</Em>
          </>
        }
        description="Notlarını konuya, döneme ya da ruh haline göre gruplandır."
        stats={
          loading || loadError
            ? undefined
            : [
                { value: collections.length, label: "Koleksiyon" },
                { value: totalPostCount, label: "Not" },
              ]
        }
        actions={
          <>
            <button
              type="button"
              onClick={() => setCreating(true)}
              aria-haspopup="dialog"
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-accent px-4 text-[13px] font-semibold text-[var(--text-on-accent)] transition-colors duration-200 hover:bg-[var(--gold-light)] active:scale-95"
            >
              <PlusIcon size={13} weight="bold" aria-hidden />
              Yeni Koleksiyon
            </button>
            <Link
              href="/notes"
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[var(--border)] px-4 text-[13px] font-medium text-[var(--text-secondary)] transition-colors duration-200 hover:border-[var(--text-faint)] hover:text-[var(--text-primary)]"
            >
              <ArrowLeftIcon size={12} weight="bold" />
              Notlarıma Dön
            </Link>
          </>
        }
      />

      {/* LAYOUT: Search pill above the grid (only when collections exist). */}
      {!loading && collections.length > 0 && (
        <div className="mb-6">
          <label className="relative block sm:max-w-sm">
            <MagnifyingGlassIcon
              size={14}
              weight="bold"
              className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              value={collectionQuery}
              onChange={(event) => setCollectionQuery(event.target.value)}
              placeholder="Koleksiyonlarda ara..."
              className="h-10 w-full rounded-full border border-[var(--border)] bg-[var(--bg-card)] pr-4 pl-10 text-[16px] text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-hidden transition-colors duration-200 focus:border-accent focus:ring-3 focus:ring-accent/15 sm:text-sm"
            />
          </label>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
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
              Koleksiyonlar <Em>Yüklenemedi</Em>
            </>
          }
          description="Bağlantını kontrol edip tekrar dene."
          primary={{ label: "Tekrar Dene", onClick: retryLoad }}
        />
      ) : collections.length === 0 ? (
        <EmptyState
          icon={<StackIcon size={22} weight="duotone" />}
          title={
            <>
              Henüz <Em>Koleksiyonun</Em> Yok
            </>
          }
          description="İlk koleksiyonunu oluştur, sonra notlarını içine ekle. İstersen profilinde de gösterebilirsin."
          primary={{ label: "Yeni Koleksiyon", onClick: () => setCreating(true) }}
          secondary={{ label: "Notlarıma Göz At", href: "/notes" }}
        />
      ) : filteredCollections.length === 0 ? (
        <EmptyState
          compact
          icon={<MagnifyingGlassIcon size={22} weight="duotone" />}
          title={
            <>
              Aramana Uyan <Em>Koleksiyon</Em> Yok
            </>
          }
          description="Başka bir kelime dene ya da aramayı temizleyip tüm koleksiyonlarını gör."
          primary={{ label: "Aramayı Temizle", onClick: () => setCollectionQuery("") }}
        />
      ) : (
        /* LAYOUT: 1 / 2 / 3 column grid of cinematic covers with staggered entrance. */
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          <h2 className="sr-only">Koleksiyonların</h2>
          {filteredCollections.map((collection, i) => (
            <motion.div
              key={collection.id}
              initial={reduceMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: EASE, delay: Math.min(i, 8) * 0.05 }}
            >
              <CollectionCard collection={collection} href={`/collections/${collection.id}`} />
            </motion.div>
          ))}
        </div>
      )}

      <section className="mt-14">
        <OrganizationGuide
          current="collections"
          title="Koleksiyon Ne Zaman İşe Yarar?"
          description="Sonra tekrar bakmak istediğin notlar için Kaydettiklerim'i, henüz izlemediğin ya da okumadığın şeyler için İstek Listesi'ni kullan. Koleksiyonlar ise yazdığın notları bir konu altında toplar."
        />
      </section>

      <Dialog
        open={creating}
        onClose={() => setCreating(false)}
        busy={isCreating}
        size="md"
        icon={<StackIcon size={30} weight="duotone" />}
        title={
          <>
            Yeni <Em>Koleksiyon</Em>
          </>
        }
        description="Bir ad ver, notlarını sonra içine eklersin."
        footer={
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setCreating(false)}
              disabled={isCreating}
              className={dialogButton.quiet}
            >
              <XIcon size={16} weight="bold" aria-hidden />
              Vazgeç
            </button>
            <button
              type="submit"
              form="new-collection"
              disabled={isCreating || title.trim() === ""}
              className={dialogButton.accent}
            >
              <PlusIcon size={16} weight="bold" aria-hidden />
              {isCreating ? "Oluşturuluyor..." : "Oluştur"}
            </button>
          </div>
        }
      >
        <form id="new-collection" onSubmit={handleSubmit} className="space-y-4">
          <label className="block">
            <span className="mb-2 flex items-center justify-between text-[12.5px] font-medium text-[var(--text-muted)]">
              Başlık
              <span className="text-[var(--text-muted)]">{title.length}/80</span>
            </span>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={80}
              placeholder="Örn. Bu yıl izlediklerim"
              className="h-11 w-full rounded-full border border-[var(--border)] bg-[var(--bg-base)] px-4 text-[16px] text-[var(--text-primary)] placeholder-[var(--text-faint)] outline-hidden transition-colors duration-200 focus:border-accent focus:ring-3 focus:ring-accent/15 sm:text-sm"
            />
          </label>
          <label className="block">
            <span className="mb-2 flex items-center justify-between text-[12.5px] font-medium text-[var(--text-muted)]">
              Açıklama
              <span className="text-[var(--text-muted)]">{description.length}/400</span>
            </span>
            <input
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={400}
              placeholder="Bu koleksiyonda neler var? Kısaca yaz"
              className="h-11 w-full rounded-full border border-[var(--border)] bg-[var(--bg-base)] px-4 text-[16px] text-[var(--text-primary)] placeholder-[var(--text-faint)] outline-hidden transition-colors duration-200 focus:border-accent focus:ring-3 focus:ring-accent/15 sm:text-sm"
            />
          </label>
        </form>
      </Dialog>
    </main>
  );
}
