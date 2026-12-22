"use client";
import React from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import {
  BellIcon,
  BookOpenIcon,
  BookmarkSimpleIcon,
  CalendarIcon,
  ChartBarIcon,
  GearIcon,
  ListChecksIcon,
  MoonIcon,
  ShieldStarIcon,
  SignOutIcon,
  SunIcon,
  UserIcon,
} from "@phosphor-icons/react";
import { AvatarImage } from "@/components/AvatarImage";
import { clearRecentViews } from "@/components/RecentlyViewed";
import { clearAllLocalDrafts } from "@/lib/local-drafts";
import { ORGANIZATION_SURFACES } from "@/lib/organization";

/* Drops the service worker's runtime caches (`*-runtime`, public/sw.js) on sign-out. */
function clearRuntimeCaches() {
  try {
    if (!("caches" in globalThis)) return;
    void caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key.endsWith("-runtime")).map((key) => caches.delete(key)))
      )
      .catch(() => {});
  } catch {
    // Cache Storage unavailable
  }
}

interface UserDropdownMenuProps {
  readonly session: {
    user?: { name?: string | null; email?: string | null } | null;
  };
  readonly userUsername: string | null;
  readonly userAvatarUrl: string | null;
  readonly isAdmin: boolean;
  readonly notificationCount: number;
  readonly theme: string;
  readonly toggleTheme: () => void;
  readonly onClose: () => void;
}

export function UserDropdownMenu({
  session,
  userUsername,
  userAvatarUrl,
  isAdmin,
  notificationCount,
  theme,
  toggleTheme,
  onClose,
}: UserDropdownMenuProps) {
  return (
    <div className="absolute right-0 top-[calc(100%+6px)] z-50 max-h-[calc(100dvh-5rem)] w-[272px] overflow-y-auto rounded-[24px] border border-[var(--border)] bg-[var(--bg-card)] shadow-[var(--shadow-deep)]">
      {/* User info */}
      <div className="flex items-center gap-3 bg-[radial-gradient(120%_140%_at_0%_0%,rgb(var(--gold-rgb)/0.26),transparent_75%)] px-4 pt-4 pb-3.5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-accent/30 bg-[var(--bg-card)]">
          <AvatarImage
            src={userAvatarUrl}
            alt={session.user?.name ?? "Avatar"}
            name={session.user?.name ?? ""}
            size={48}
            className="h-full w-full object-cover"
            textClassName="text-lg font-bold text-accent"
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15.5px] font-bold leading-tight tracking-[-0.02em] text-[var(--text-primary)]">
            {session.user?.name}
          </p>
          <p className="mt-0.5 truncate text-[12px] leading-tight text-[var(--text-muted)]">
            {session.user?.email}
          </p>
        </div>
      </div>

      {/* Nav items */}
      <div className="p-2">
        {userUsername && (
          <DropdownLink
            href={`/profile/${userUsername}`}
            onClose={onClose}
            icon={<UserIcon size={17} weight="duotone" />}
          >
            Profilim
          </DropdownLink>
        )}
        <DropdownLink href="/profile/settings" onClose={onClose} icon={<GearIcon size={17} weight="duotone" />}>
          Ayarlar
        </DropdownLink>
      </div>

      {/* Mobile-only: Bildirimler & Tema — compact row */}
      <div className="flex items-center border-b border-t border-[var(--border-header)] sm:hidden">
        <Link
          href="/notifications"
          onClick={onClose}
          className="flex flex-1 items-center justify-center gap-2 py-3 text-[13px] font-medium text-[var(--text-secondary)] transition-colors duration-100 hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
        >
          <span className="relative">
            <BellIcon size={17} weight={notificationCount > 0 ? "fill" : "duotone"} />
            {notificationCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex min-w-[14px] items-center justify-center rounded-full bg-accent px-0.5 text-[10.5px] font-bold leading-[14px] text-[var(--text-on-accent)]">
                {notificationCount > 9 ? "9+" : notificationCount}
              </span>
            )}
          </span>{" "}
          Bildirimler
        </Link>
        <div className="h-5 w-px bg-[var(--border-header)]" />
        <button
          onClick={() => {
            toggleTheme();
            onClose();
          }}
          className="flex flex-1 items-center justify-center gap-2 py-3 text-[13px] font-medium text-[var(--text-secondary)] transition-colors duration-100 hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
        >
          {theme === "dark" ? <SunIcon size={17} weight="duotone" /> : <MoonIcon size={17} weight="duotone" />}
          {theme === "dark" ? "Açık Tema" : "Koyu Tema"}
        </button>
      </div>

      {/* Nav items continued */}
      <div className="p-2">
        <DropdownLink
          href={ORGANIZATION_SURFACES.bookmarks.href}
          onClose={onClose}
          icon={<BookmarkSimpleIcon size={17} weight="duotone" />}
        >
          {ORGANIZATION_SURFACES.bookmarks.label}
        </DropdownLink>
        <DropdownLink href="/collections" onClose={onClose} icon={<BookOpenIcon size={17} weight="duotone" />}>
          Koleksiyonlar
        </DropdownLink>
        <DropdownLink href="/watchlist" onClose={onClose} icon={<ListChecksIcon size={17} weight="duotone" />}>
          İstek Listesi
        </DropdownLink>
        <DropdownLink href="/stats" onClose={onClose} icon={<ChartBarIcon size={17} weight="duotone" />}>
          İstatistikler
        </DropdownLink>
        <DropdownLink
          href="/stats/year-in-review"
          onClose={onClose}
          icon={<CalendarIcon size={17} weight="duotone" />}
        >
          Yılın Özeti
        </DropdownLink>
      </div>

      {isAdmin && (
        <>
          <div className="border-t border-[var(--border-header)]" />
          <div className="p-2">
            <Link
              href="/admin"
              onClick={onClose}
              className="flex items-center gap-3 rounded-2xl border border-accent/25 bg-accent/8 px-3 py-2 text-[13px] font-semibold text-[var(--gold)] transition-colors duration-100 hover:border-accent/40 hover:bg-accent/14 hover:text-[var(--gold-light)]"
            >
              <ShieldStarIcon size={18} weight="duotone" />
              Admin Paneli
              <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[var(--gold)] opacity-85 shadow-[0_0_0_3px_rgb(var(--gold-rgb)/0.14)]" />
            </Link>
          </div>
        </>
      )}

      <div className="border-t border-[var(--border-header)]" />

      <div className="p-2">
        <button
          onClick={() => {
            localStorage.removeItem("dn_username");
            // Unsent drafts, the recently viewed list and cached responses must not
            // survive into the next account on this device.
            clearAllLocalDrafts();
            clearRecentViews();
            clearRuntimeCaches();
            signOut({ callbackUrl: "/" });
          }}
          className="flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-[13px] font-medium text-[var(--danger)] transition-colors duration-100 hover:bg-danger/10 hover:text-[var(--danger-light)]"
        >
          <SignOutIcon size={18} weight="duotone" />
          Çıkış Yap
        </button>
      </div>
    </div>
  );
}

/* ── Dropdown link helper ── */
function DropdownLink({
  href,
  onClose,
  icon,
  children,
}: {
  readonly href: string;
  readonly onClose: () => void;
  readonly icon: React.ReactNode;
  readonly children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      onClick={onClose}
      className="group flex items-center gap-3 rounded-2xl p-1.5 text-[13.5px] font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--bg-raised)]"
    >
      <span
        aria-hidden
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[var(--bg-raised)] text-[var(--text-secondary)] transition-colors duration-150 group-hover:bg-accent group-hover:text-[var(--text-on-accent)]"
      >
        {icon}
      </span>
      {children}
    </Link>
  );
}
