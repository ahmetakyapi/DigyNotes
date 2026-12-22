"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { signIn, useSession } from "next-auth/react";
import { motion, useReducedMotion } from "motion/react";
import {
  AtIcon,
  BellIcon,
  BellRingingIcon,
  CaretDownIcon,
  ChatCircleIcon,
  CheckCircleIcon,
  FunnelSimpleIcon,
  HeartIcon,
  ListIcon,
  SignInIcon,
  UserPlusIcon,
} from "@phosphor-icons/react";
import { AvatarImage } from "@/components/AvatarImage";
import { PageHeader, Em } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import toast from "react-hot-toast";

interface NotificationItem {
  id: string;
  type: string;
  text: string;
  href: string;
  read: boolean;
  createdAt: string;
  kindLabel?: string | null;
  contextTitle?: string | null;
  preview?: string | null;
  actor?: {
    id: string;
    name: string;
    username: string | null;
    avatarUrl: string | null;
  };
}

const EASE = [0.16, 1, 0.3, 1] as const;
/* Notifications per request; older ones come with "Daha Fazla Bildirim". */
const PAGE_SIZE = 50;

function formatDate(value: string) {
  return new Date(value).toLocaleString("tr-TR", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function NotificationsPage() {
  const { status } = useSession();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [total, setTotal] = useState<number | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [activeFilter, setActiveFilter] = useState<"all" | "unread" | "read">("all");
  const [loadError, setLoadError] = useState<string | null>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (status === "loading") {
      setLoading(true);
      return;
    }

    if (status === "unauthenticated") {
      setNotifications([]);
      setUnreadCount(0);
      setTotal(null);
      setNextCursor(null);
      setLoadError(null);
      setLoading(false);
      return;
    }

    let cancelled = false;

    const fetchNotifications = async () => {
      setLoading(true);
      setLoadError(null);

      try {
        const response = await fetch(`/api/notifications?limit=${PAGE_SIZE}`, {
          cache: "no-store",
        });
        if (response.status === 401) {
          if (!cancelled) {
            setNotifications([]);
            setUnreadCount(0);
            setTotal(null);
            setNextCursor(null);
          }
          return;
        }

        if (!response.ok) {
          throw new Error();
        }

        const data = await response.json();
        if (cancelled) return;

        setNotifications(Array.isArray(data?.notifications) ? data.notifications : []);
        setUnreadCount(typeof data?.unreadCount === "number" ? data.unreadCount : 0);
        setTotal(typeof data?.total === "number" ? data.total : null);
        setNextCursor(typeof data?.nextCursor === "string" ? data.nextCursor : null);
      } catch {
        if (!cancelled) {
          setNotifications([]);
          setUnreadCount(0);
          setTotal(null);
          setNextCursor(null);
          setLoadError("Bildirimler yüklenemedi. Biraz sonra tekrar dene.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void fetchNotifications();

    return () => {
      cancelled = true;
    };
  }, [status]);

  const markAllRead = async () => {
    if (unreadCount === 0 || markingAll) return;

    setMarkingAll(true);
    try {
      const response = await fetch("/api/notifications/read-all", {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error();
      }

      setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
      setUnreadCount(0);
      window.dispatchEvent(new Event("notifications:refresh"));
      toast.success("Tüm bildirimler okundu");
    } catch {
      toast.error("Bildirimler güncellenemedi");
    } finally {
      setMarkingAll(false);
    }
  };

  const loadMore = async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const response = await fetch(
        `/api/notifications?limit=${PAGE_SIZE}&cursor=${encodeURIComponent(nextCursor)}`,
        { cache: "no-store" }
      );
      if (!response.ok) {
        throw new Error();
      }
      const data = await response.json();
      const incoming: NotificationItem[] = Array.isArray(data?.notifications)
        ? data.notifications
        : [];
      setNotifications((prev) => {
        const known = new Set(prev.map((item) => item.id));
        return [...prev, ...incoming.filter((item) => !known.has(item.id))];
      });
      setNextCursor(typeof data?.nextCursor === "string" ? data.nextCursor : null);
      if (typeof data?.unreadCount === "number") {
        setUnreadCount(data.unreadCount);
      }
    } catch {
      toast.error("Bildirimler yüklenemedi");
    } finally {
      setLoadingMore(false);
    }
  };

  const filteredNotifications = useMemo(() => {
    if (activeFilter === "unread") {
      return notifications.filter((item) => !item.read);
    }
    if (activeFilter === "read") {
      return notifications.filter((item) => item.read);
    }
    return notifications;
  }, [activeFilter, notifications]);

  const unreadNotifications = filteredNotifications.filter((item) => !item.read);
  const readNotifications = filteredNotifications.filter((item) => item.read);

  /* Decides from render-time state (a flag set inside a setState updater is read before
     React runs it), and refreshes the shell badge only once the server has answered. */
  const markNotificationRead = async (notificationId: string) => {
    const target = notifications.find((item) => item.id === notificationId);
    if (!target || target.read) return;

    setNotifications((prev) =>
      prev.map((item) => (item.id === notificationId ? { ...item, read: true } : item))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));

    try {
      const response = await fetch(`/api/notifications/${notificationId}/read`, {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error();
      }
    } catch {
      setNotifications((prev) =>
        prev.map((item) => (item.id === notificationId ? { ...item, read: false } : item))
      );
      setUnreadCount((prev) => prev + 1);
    } finally {
      window.dispatchEvent(new Event("notifications:refresh"));
    }
  };

  if (status === "unauthenticated") {
    return (
      <main className="mx-auto max-w-3xl px-4 pt-8 pb-12 sm:px-6 sm:pt-10">
        {/* LAYOUT: Masthead (index 10) → sign-in empty state. */}
        <PageHeader
          index="10"
          eyebrow="Bildirimler"
          title={
            <>
              <Em>Bildirimler</Em>
            </>
          }
          description="Takip, beğeni, yorum ve bahsetmelerin hepsi burada."
        />
        <EmptyState
          icon={<BellIcon size={22} weight="duotone" />}
          title={
            <>
              Bildirimler İçin <Em>Giriş Yap</Em>
            </>
          }
          description="Takip, yorum ve beğeni bildirimlerini görmek için giriş yapman gerekiyor."
          primary={{
            label: "Giriş Yap",
            icon: <SignInIcon size={16} weight="bold" aria-hidden />,
            onClick: () => void signIn(),
          }}
          secondary={{ label: "Keşfet", href: "/discover" }}
        />
      </main>
    );
  }

  const headerStats = !loading
    ? [
        ...(unreadCount > 0 ? [{ value: unreadCount, label: "Okunmamış" }] : []),
        ...((total ?? notifications.length) > 0
          ? [{ value: total ?? notifications.length, label: "Toplam" }]
          : []),
      ]
    : undefined;

  const renderCards = (items: NotificationItem[]) =>
    items.map((notification, i) => (
      <motion.div
        key={notification.id}
        initial={reduce ? false : { opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: EASE, delay: Math.min(i, 8) * 0.05 }}
      >
        <NotificationCard notification={notification} onOpen={markNotificationRead} />
      </motion.div>
    ));

  return (
    <main className="mx-auto max-w-3xl px-4 pt-8 pb-12 sm:px-6 sm:pt-10">
      {/* LAYOUT: Masthead (index 10, mark-all action) → pill filter + last activity → grouped rows. */}
      <PageHeader
        index="10"
        eyebrow="Bildirimler"
        title={
          <>
            <Em>Bildirimler</Em>
          </>
        }
        description="Takip, beğeni, yorum ve bahsetmelerin hepsi burada."
        stats={headerStats}
        actions={
          unreadCount > 0 ? (
            <button
              type="button"
              onClick={markAllRead}
              disabled={markingAll}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-card)] px-4 text-xs font-semibold text-[var(--text-secondary)] transition-colors duration-200 hover:border-[var(--text-faint)] hover:text-[var(--gold)] focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:outline-hidden active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <CheckCircleIcon size={14} weight="bold" />
              {markingAll ? "İşaretleniyor..." : "Tümünü Okundu İşaretle"}
            </button>
          ) : undefined
        }
      />

      {/* LAYOUT: Pill segmented filter left, mono "last activity" meta right. */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Bildirimleri Filtrele"
          className="inline-flex rounded-full border border-[var(--border)] bg-[var(--bg-card)] p-1"
        >
          {[
            { key: "all", label: "Tümü" },
            { key: "unread", label: "Okunmamış" },
            { key: "read", label: "Okunan" },
          ].map((filter) => (
            <button
              key={filter.key}
              type="button"
              aria-pressed={activeFilter === filter.key}
              onClick={() => setActiveFilter(filter.key as "all" | "unread" | "read")}
              className={`min-h-10 cursor-pointer rounded-full px-4 py-1.5 text-[13px] font-semibold transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:outline-hidden sm:min-h-8 ${
                activeFilter === filter.key
                  ? "bg-accent text-[var(--text-on-accent)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      {loadError && !loading && (
        <div className="mb-6 rounded-[20px] border border-accent/20 bg-accent/5 px-4 py-3 text-sm text-[var(--text-secondary)]">
          {loadError}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="h-20 animate-pulse rounded-[24px] border border-[var(--border)] bg-[var(--bg-card)]"
            />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={<BellRingingIcon size={22} weight="duotone" />}
          title={
            <>
              Henüz <Em>Bildirimin</Em> Yok
            </>
          }
          description="Biri seni takip ettiğinde, notunu beğendiğinde ya da bir yorumda andığında burada göreceksin."
          primary={{ label: "Keşfet", href: "/discover" }}
        />
      ) : (
        <div className="space-y-8">
          {unreadNotifications.length > 0 && (
            <section>
              <div className="mb-3 flex items-center gap-3">
                <h2 className="dn-eyebrow">Okunmamış</h2>
                <span className="h-px flex-1 bg-[var(--border)]" />
                <span className="dn-mono text-[12px] text-[var(--text-secondary)]">
                  {unreadNotifications.length}
                </span>
              </div>
              <div className="space-y-3">{renderCards(unreadNotifications)}</div>
            </section>
          )}

          {readNotifications.length > 0 && (
            <section>
              <div className="mb-3 flex items-center gap-3">
                <h2 className="dn-eyebrow">Daha Önce</h2>
                <span className="h-px flex-1 bg-[var(--border)]" />
                <span className="dn-mono text-[12px] text-[var(--text-secondary)]">
                  {readNotifications.length}
                </span>
              </div>
              <div className="space-y-3">{renderCards(readNotifications)}</div>
            </section>
          )}

          {filteredNotifications.length === 0 && (
            <EmptyState
              compact
              icon={<FunnelSimpleIcon size={22} weight="duotone" />}
              title={
                <>
                  Burada <Em>Bildirim</Em> Yok
                </>
              }
              description="Seçtiğin filtreye uyan bildirim yok."
              primary={{
                label: "Tümünü Göster",
                icon: <ListIcon size={16} weight="bold" aria-hidden />,
                onClick: () => setActiveFilter("all"),
              }}
            />
          )}

          {nextCursor && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => void loadMore()}
                disabled={loadingMore}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg-card)] px-5 text-[13px] font-semibold text-[var(--text-secondary)] transition-colors duration-200 hover:border-accent/40 hover:text-accent focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:outline-hidden disabled:cursor-not-allowed disabled:opacity-60"
              >
                <CaretDownIcon size={15} weight="bold" aria-hidden />
                {loadingMore ? "Yükleniyor..." : "Daha Fazla Bildirim"}
              </button>
            </div>
          )}
        </div>
      )}
    </main>
  );
}

const KIND_ICONS: Record<string, typeof BellIcon> = {
  follow: UserPlusIcon,
  like: HeartIcon,
  comment_like: HeartIcon,
  comment: ChatCircleIcon,
  mention: AtIcon,
};

/* What happened, as a small icon on the avatar instead of a label repeating the sentence. */
function KindBadge({ type, label }: { type: string; label?: string | null }) {
  const Icon = KIND_ICONS[type] ?? BellIcon;
  return (
    <span
      title={label ?? undefined}
      className={`absolute -right-1.5 -bottom-1.5 flex h-[22px] w-[22px] items-center justify-center rounded-full border-2 border-[var(--bg-card)] text-[var(--text-on-accent)] ${
        type === "comment" || type === "mention" ? "bg-accent-2" : "bg-accent"
      }`}
    >
      <Icon size={11} weight="fill" aria-hidden />
    </span>
  );
}

function NotificationCard({
  notification,
  onOpen,
}: {
  notification: NotificationItem;
  onOpen: (notificationId: string) => Promise<void>;
}) {
  return (
    /* LAYOUT: Avatar · (unread dot + text) · kind icon on the avatar · preview · mono timestamp. */
    <Link
      href={notification.href}
      onClick={() => {
        if (!notification.read) {
          void onOpen(notification.id);
        }
      }}
      className={`group block rounded-[24px] border px-5 py-4 transition-colors duration-300 ease-out-expo ${
        notification.read
          ? "border-[var(--border)] bg-[var(--bg-card)] hover:border-[var(--text-faint)]"
          : "border-accent/25 bg-accent/[0.06] hover:border-accent/40"
      }`}
    >
      <div className="flex items-start gap-3.5">
        <div className="relative shrink-0">
          <div
            className={`flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border ${
              notification.read
                ? "border-[var(--border)] bg-[var(--bg-raised)]"
                : "border-accent/25 bg-accent/10"
            }`}
          >
            <AvatarImage
              src={notification.actor?.avatarUrl ?? null}
              alt={notification.actor?.name ?? ""}
              name={notification.actor?.name ?? "?"}
              size={40}
              className="h-full w-full object-cover"
              textClassName={`text-sm font-bold ${notification.read ? "text-[var(--text-muted)]" : "text-[var(--gold)]"}`}
            />
          </div>
          <KindBadge type={notification.type} label={notification.kindLabel} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            {!notification.read && (
              <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--gold)]" />
            )}
            <p
              className={`text-[15px] leading-snug tracking-[-0.01em] text-[var(--text-primary)] transition-colors duration-200 group-hover:text-[var(--gold)] ${
                notification.read ? "font-medium" : "font-semibold"
              }`}
            >
              {notification.text}
            </p>
          </div>
          {/* The sentence names the note or the comment's note already; only what it leaves out. */}
          {notification.contextTitle && !notification.text.includes(notification.contextTitle) && (
            <p className="mt-1 truncate text-[13px] font-medium text-[var(--text-muted)]">
              {notification.contextTitle}
            </p>
          )}
          {notification.preview && (
            <p className="mt-2 line-clamp-2 text-[13px] leading-5 text-[var(--text-secondary)]">
              {notification.preview}
            </p>
          )}
          <p className="mt-2 text-[12px] font-medium text-[var(--text-muted)]">
            {formatDate(notification.createdAt)}
          </p>
        </div>
      </div>
    </Link>
  );
}
