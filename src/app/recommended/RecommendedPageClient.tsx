"use client";
import { TILE_GRID, tileSpan } from "@/lib/tile-grid";
import { useEffect, useMemo, useState } from "react";
import { CompassIcon, SparkleIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { normalizeCategory } from "@/lib/categories";
import { Post } from "@/types";
import { NoteTile, NoteTileSkeleton } from "@/components/NoteTile";
import { PageHeader, Em } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";

/** A suggestion carries the one-line reason it was picked (`src/lib/recommendations.ts`). */
type RecommendedPost = Post & { recommendationReason?: string };

export default function RecommendedPageClient() {
  const [posts, setPosts] = useState<RecommendedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [requiresLogin, setRequiresLogin] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    fetch("/api/recommendations")
      .then(async (r) => {
        if (r.status === 401) {
          setRequiresLogin(true);
          return [];
        }
        if (!r.ok) {
          setLoadFailed(true);
          return [];
        }
        return r.json();
      })
      .then((data) => {
        setPosts(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => {
        setLoadFailed(true);
        setLoading(false);
      });
  }, []);

  const categoryCount = useMemo(
    () => new Set(posts.map((post) => normalizeCategory(post.category))).size,
    [posts]
  );
  const authorCount = useMemo(
    () => new Set(posts.map((post) => post.user?.id || post.user?.username).filter(Boolean)).size,
    [posts]
  );

  const headerStats =
    !loading && !requiresLogin && !loadFailed && posts.length > 0
      ? [
          { value: posts.length, label: "Öneri" },
          ...(categoryCount > 0 ? [{ value: categoryCount, label: "Kategori" }] : []),
          ...(authorCount > 0 ? [{ value: authorCount, label: "Profil" }] : []),
        ]
      : undefined;

  return (
    <main className="mx-auto max-w-6xl px-4 pt-8 pb-12 sm:px-6 sm:pt-10">
      {/* LAYOUT: Editorial masthead (index 08) → state block (skeleton / empty / 3-col grid). */}
      <PageHeader
        index="08"
        eyebrow="Öneriler"
        title={
          <>
            Sana <Em>Önerilenler</Em>
          </>
        }
        description="Etiketlerine, puanlarına ve en çok not aldığın kategorilere bakarak seçtiklerimiz."
        stats={headerStats}
      />

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <NoteTileSkeleton key={i} />
          ))}
        </div>
      ) : requiresLogin ? (
        <EmptyState
          icon={<SparkleIcon size={22} weight="duotone" />}
          title={
            <>
              Önerileri Görmek İçin <Em>Giriş Yap</Em>
            </>
          }
          description="Öneriler senin notlarına göre hazırlanıyor. Giriş yaptığında sana uygun notları burada görürsün."
          primary={{ label: "Giriş Yap", href: "/login" }}
          secondary={{ label: "Keşfet", href: "/discover" }}
        />
      ) : loadFailed ? (
        <EmptyState
          icon={<WarningCircleIcon size={22} weight="duotone" />}
          title={
            <>
              Öneriler <Em>Yüklenemedi</Em>
            </>
          }
          description="Bir sorun oldu. Biraz sonra tekrar dene."
          primary={{ label: "Notlarıma Dön", href: "/notes" }}
        />
      ) : posts.length === 0 ? (
        <EmptyState
          icon={<CompassIcon size={22} weight="duotone" />}
          title={
            <>
              Henüz <Em>Öneri</Em> Yok
            </>
          }
          description="Birkaç not ekleyip etiketledikçe önerilerin burada belirmeye başlayacak."
          primary={{ label: "Notlarıma Dön", href: "/notes" }}
          secondary={{ label: "Keşfet", href: "/discover" }}
        />
      ) : (
        <section>
          {/* LAYOUT: Responsive 1/2/3-column grid (the last row is always full), staggered entrance. */}
          <h2 className="sr-only">Önerilen Notlar</h2>
          <div className={TILE_GRID}>
            {posts.map((post, i) => (
              <div
                key={post.id}
                className={`dn-reveal h-full ${tileSpan(i, posts.length)} ${["", "dn-reveal-late", "dn-reveal-later"][i % 3]}`}
              >
                <NoteTile post={post} reason={post.recommendationReason} showTags />
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
