"use client";
import React, { useRef, useState, useEffect, Suspense } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { useSession } from "next-auth/react";
import {
  BellIcon,
  MoonIcon,
  PlusIcon,
  SignInIcon,
  SunIcon,
  UserPlusIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react";
import { SearchBar } from "@/components/SearchBar";
import { FIXED_CATEGORIES, getCategoryLabel, normalizeCategory } from "@/lib/categories";
import { useTheme } from "@/components/ThemeProvider";
import { UserDropdownMenu } from "@/components/appshell/UserDropdownMenu";
import { MobileTabBar } from "@/components/appshell/MobileTabBar";
import { DesktopGlobalNav } from "@/components/appshell/DesktopGlobalNav";
import { AvatarImage } from "@/components/AvatarImage";
import { Wordmark } from "@/components/Wordmark";
import { WelcomeReveal } from "@/components/intro/Welcome";
import { isProtectedPagePath } from "@/lib/protected-routes";
import { useIsHydrating } from "@/hooks/useIsHydrating";

export default function AppShell({ children }: { readonly children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  // A shared note, profile or tag opened without an account: no app controls, a way in instead.
  // A session refetch that fails offline also reads "unauthenticated", so a tab that has
  // had a session keeps the app header (signing out reloads the page).
  const [hadSession, setHadSession] = useState(Boolean(session));
  if (session && !hadSession) setHadSession(true);
  const isGuest = status === "unauthenticated" && !hadSession && !isProtectedPagePath(pathname);
  const { theme, toggleTheme } = useTheme();
  const reduceMotion = useReducedMotion();
  // Server HTML and the hydration render skip the page fade, so content is visible before JS.
  const hydrating = useIsHydrating();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [userUsername, setUserUsername] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const userMenuButtonRef = useRef<HTMLButtonElement>(null);

  const sessionUserId = session?.user?.id;
  useEffect(() => {
    // Anonymous visitors (public notes, tags) have no profile; the protected API would
    // only redirect to /login and render it (ERR-RT-002).
    if (!sessionUserId) return;

    // Önce cache'ten hemen yükle
    const cached = localStorage.getItem("dn_username");
    if (cached) setUserUsername(cached);

    // Sonra API'dan doğrula/güncelle
    const controller = new AbortController();
    fetch("/api/users/me", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.username) {
          setUserUsername(data.username);
          localStorage.setItem("dn_username", data.username);
        }
        if (data?.isAdmin) setIsAdmin(true);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [sessionUserId]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Escape closes the user menu from anywhere and gives the focus back to the avatar.
  useEffect(() => {
    if (!showUserMenu) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setShowUserMenu(false);
      userMenuButtonRef.current?.focus();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [showUserMenu]);

  useEffect(() => {
    if (!session?.user) {
      setNotificationCount(0);
      return;
    }

    let active = true;

    const loadNotifications = async () => {
      try {
        const response = await fetch("/api/notifications?countOnly=1", { cache: "no-store" });
        if (!response.ok) return;
        const data = await response.json();
        if (active && typeof data?.unreadCount === "number") {
          setNotificationCount(data.unreadCount);
        }
      } catch {
        if (active) setNotificationCount(0);
      }
    };

    const handleRefresh = () => {
      void loadNotifications();
    };

    void loadNotifications();
    globalThis.addEventListener("notifications:refresh", handleRefresh);
    return () => {
      active = false;
      globalThis.removeEventListener("notifications:refresh", handleRefresh);
    };
  }, [session?.user]);

  const getActiveCategory = () => {
    if (pathname === "/notes") return "all";
    const match = /^\/category\/(.+)/.exec(pathname);
    return match ? normalizeCategory(decodeURIComponent(match[1])) : "";
  };
  const activeCategory = getActiveCategory();
  const isDiscover = pathname === "/discover";
  const isFeed = pathname === "/feed";
  const isRecommended = pathname === "/recommended";
  const isNotifications = pathname === "/notifications";
  const isComposerRoute = pathname === "/new-post" || /^\/posts\/[^/]+\/edit$/.test(pathname);
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");
  // Settings has its own save bar in the same place.
  const hideMobileBottomTabs =
    isGuest || isComposerRoute || isAdminRoute || pathname === "/profile/settings";
  const isNotes =
    pathname === "/notes" ||
    pathname.startsWith("/category/") ||
    pathname.startsWith("/posts/") ||
    pathname === "/new-post";
  const isProfile = pathname.startsWith("/profile");
  const userInitial = session?.user?.name?.charAt(0)?.toLocaleUpperCase("tr-TR") ?? "?";
  const userAvatarUrl = session?.user?.avatarUrl ?? null;

  return (
    <>
      <WelcomeReveal />

      {/* ─── SKIP LINK ─── */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[200] focus:rounded-lg focus:bg-[var(--bg-card)] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-[var(--gold)] focus:shadow-lg focus:ring-1 focus:ring-[var(--border)]"
      >
        Ana İçeriğe Geç
      </a>

      {/* ─── HEADER ─── */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-header)] bg-[var(--header-glass)] backdrop-blur-md">
        <div className="mx-auto max-w-6xl pr-2.5 pl-0 sm:px-6">
          {/* ══ TOP ROW ══ */}
          <div className="flex h-[58px] items-center justify-between sm:h-[60px]">
            {/* Logo */}
            <Link
              href={isGuest ? "/" : "/notes"}
              className="group flex shrink-0 items-center gap-3 pl-3.5 transition-opacity duration-200 hover:opacity-80 sm:pl-0"
            >
              <Wordmark size="md" />
              <span className="hidden border-l border-[var(--border)] pl-3 text-[12px] font-medium text-[var(--text-muted)] lg:inline">
                Not Defterin
              </span>
            </Link>

            {/* Actions */}
            {isGuest ? (
              <GuestActions pathname={pathname} theme={theme} toggleTheme={toggleTheme} />
            ) : (
              <div className="flex items-center gap-2.5 sm:gap-1.5">
                {/* Search */}
                <Suspense>
                  <SearchBar />
                </Suspense>

                <Link
                  href="/notifications"
                  title="Bildirimler"
                  aria-label={
                    notificationCount > 0
                      ? `Bildirimler, ${notificationCount} okunmamış`
                      : "Bildirimler"
                  }
                  aria-current={isNotifications ? "page" : undefined}
                  className={`relative hidden h-10 w-10 items-center justify-center rounded-full border border-transparent bg-transparent text-[var(--text-secondary)] transition-colors duration-200 hover:border-[var(--border)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-hidden sm:flex ${
                    isNotifications
                      ? "!border-[var(--border)] !bg-[var(--bg-card)] !text-[var(--gold)]"
                      : ""
                  }`}
                >
                  <BellIcon size={18} weight={isNotifications ? "fill" : "regular"} />
                  {notificationCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 flex min-w-[18px] items-center justify-center rounded-full border-2 border-[var(--bg-base)] bg-accent px-1 text-[11px] leading-[16px] font-bold text-[var(--text-on-accent)]">
                      {notificationCount > 9 ? "9+" : notificationCount}
                    </span>
                  )}
                </Link>

                {/* Theme toggle — hidden on mobile, moved to settings */}
                <button
                  onClick={toggleTheme}
                  title={theme === "dark" ? "Açık Temaya Geç" : "Koyu Temaya Geç"}
                  aria-label={theme === "dark" ? "Açık Temaya Geç" : "Koyu Temaya Geç"}
                  className="hidden h-10 w-10 items-center justify-center rounded-full border border-transparent bg-transparent text-[var(--text-secondary)] transition-colors duration-200 hover:border-[var(--border)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-hidden sm:flex"
                >
                  {theme === "dark" ? <SunIcon size={18} /> : <MoonIcon size={18} />}
                </button>

                {/* + Yeni Not */}
                <div className="relative sm:mx-1.5">
                  <Link
                    href="/new-post"
                    aria-label="Yeni Not Ekle"
                    title="Yeni Not Ekle"
                    className="dn-new-note-soft-glow group flex h-10 items-center justify-center gap-1.5 rounded-full bg-[var(--gold)] px-3.5 text-[var(--text-on-accent)] transition duration-300 ease-out-expo hover:-translate-y-px hover:bg-[var(--gold-light)] active:scale-[0.96] sm:px-4 sm:text-[13px] sm:font-semibold"
                  >
                    {/* Plus icon */}
                    <span className="flex items-center justify-center">
                      <PlusIcon
                        size={14}
                        weight="bold"
                        className="shrink-0 transition-transform duration-500 ease-out-expo group-hover:rotate-90"
                      />
                    </span>
                    <span className="text-[12px] font-semibold sm:text-[13px]">
                      <span className="sm:hidden">Not</span>
                      <span className="hidden sm:inline">Yeni Not</span>
                    </span>
                  </Link>
                </div>

                {/* Avatar */}
                {session && (
                  <div
                    className="relative"
                    ref={userMenuRef}
                    onBlur={(e) => {
                      // Tabbing past the last item leaves the menu; a click on empty space doesn't.
                      const next = e.relatedTarget as Node | null;
                      if (next && !e.currentTarget.contains(next)) setShowUserMenu(false);
                    }}
                  >
                    <button
                      ref={userMenuButtonRef}
                      onClick={() => setShowUserMenu(!showUserMenu)}
                      aria-label={`Kullanıcı menüsü — ${session.user?.name ?? ""}`}
                      aria-expanded={showUserMenu}
                      aria-haspopup="true"
                      className={`flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full transition duration-150 select-none sm:h-10 sm:w-10 sm:shadow-none ${
                        showUserMenu
                          ? "bg-[var(--bg-raised)] shadow-[0_0_0_2px_var(--gold),0_8px_20px_rgb(var(--ink-rgb)/0.28)]"
                          : "bg-[var(--bg-raised)] shadow-[0_0_0_1px_var(--border),0_6px_18px_rgb(var(--ink-rgb)/0.24)] hover:shadow-[0_0_0_1px_var(--gold),0_8px_20px_rgb(var(--ink-rgb)/0.28)]"
                      }`}
                    >
                      <AvatarImage
                        src={userAvatarUrl}
                        alt={session.user?.name ?? "Avatar"}
                        name={session.user?.name ?? ""}
                        size={40}
                        className="h-full w-full object-cover"
                        textClassName="text-[12px] font-bold text-accent sm:text-[13px]"
                      />
                    </button>

                    {/* ── Dropdown menu ── */}
                    {showUserMenu && (
                      <UserDropdownMenu
                        session={session}
                        userUsername={userUsername}
                        userAvatarUrl={userAvatarUrl}
                        isAdmin={isAdmin}
                        notificationCount={notificationCount}
                        theme={theme}
                        toggleTheme={toggleTheme}
                        onClose={() => setShowUserMenu(false)}
                      />
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ══ CATEGORY STRIP ══ */}

          {/* ── Mobile: yatay kategori chipleri ── */}
          {(pathname === "/notes" || pathname.startsWith("/category/")) && (
            <div className="pt-2.5 pb-3 sm:hidden">
              <nav
                aria-label="Kategoriler"
                className="scrollbar-hide flex items-center gap-2 overflow-x-auto px-2 py-0.5"
              >
                {/* Real links: prefetched, open in a new tab, announced as the current page. */}
                <Link
                  href="/notes"
                  aria-current={activeCategory === "all" ? "page" : undefined}
                  className={`flex h-9 shrink-0 snap-start items-center justify-center rounded-full px-4 text-[13px] font-medium transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)] focus-visible:outline-solid active:scale-95 ${
                    activeCategory === "all"
                      ? "bg-accent text-[var(--text-on-accent)]"
                      : "bg-[var(--bg-card)] text-[var(--text-secondary)] ring-1 ring-[var(--border)]"
                  }`}
                >
                  Son Notlar
                </Link>
                {FIXED_CATEGORIES.map((cat) => {
                  const isActive = activeCategory === cat;
                  return (
                    <Link
                      key={cat}
                      href={`/category/${encodeURIComponent(cat)}`}
                      aria-current={isActive ? "page" : undefined}
                      className={`flex h-9 shrink-0 snap-start items-center justify-center rounded-full px-3.5 text-[13px] font-medium transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--gold)] focus-visible:outline-solid active:scale-95 ${
                        isActive
                          ? "bg-accent text-[var(--text-on-accent)]"
                          : "bg-[var(--bg-card)] text-[var(--text-secondary)] ring-1 ring-[var(--border)]"
                      }`}
                    >
                      {getCategoryLabel(cat)}
                    </Link>
                  );
                })}
              </nav>
            </div>
          )}

          {/* ── Desktop: scrollable single row ── */}
          {!isGuest && (
            <nav
              aria-label="Ana menü"
              ref={scrollRef}
              className="scrollbar-hide hidden items-center overflow-x-auto sm:flex"
            >
              <NavTab active={activeCategory === "all"} href="/notes">
                Son Notlar
              </NavTab>
              {FIXED_CATEGORIES.map((cat) => (
                <NavTab
                  key={cat}
                  active={activeCategory === cat}
                  href={`/category/${encodeURIComponent(cat)}`}
                >
                  {getCategoryLabel(cat)}
                </NavTab>
              ))}

              {/* spacer + ayraç + global nav */}
              <div className="min-w-[24px] flex-1" />
              <div className="mx-2 flex shrink-0 items-center self-stretch">
                <div className="h-4 w-px bg-[var(--border)]" />
              </div>
              <DesktopGlobalNav
                isFeed={isFeed}
                isRecommended={isRecommended}
                isDiscover={isDiscover}
              />
            </nav>
          )}
        </div>
      </header>

      {/* ─── MAIN ─── */}
      {/* Not <main>: every page brings its own, two nested ones confuse screen readers. */}
      <div
        id="main-content"
        tabIndex={-1}
        className={hideMobileBottomTabs ? "pb-0 outline-hidden" : "pb-24 outline-hidden sm:pb-0"}
      >
        <motion.div
          key={pathname}
          initial={reduceMotion || hydrating ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        >
          {children}
        </motion.div>
      </div>

      {/* ─── MOBILE BOTTOM TAB BAR ─── */}
      {!hideMobileBottomTabs && (
        <MobileTabBar
          isNotes={isNotes}
          isFeed={isFeed}
          isRecommended={isRecommended}
          isDiscover={isDiscover}
          isProfile={isProfile}
          userInitial={userInitial}
          userUsername={userUsername}
        />
      )}
    </>
  );
}

/* ── Header actions without an account ── */
function GuestActions({
  pathname,
  theme,
  toggleTheme,
}: {
  readonly pathname: string;
  readonly theme: string;
  readonly toggleTheme: () => void;
}) {
  const quiet =
    "inline-flex h-10 items-center gap-1.5 rounded-full px-2 text-[13px] whitespace-nowrap sm:px-3 font-medium text-[var(--text-secondary)] transition-colors duration-200 hover:text-[var(--text-primary)] focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-hidden";
  const label = theme === "dark" ? "Açık Temaya Geç" : "Koyu Temaya Geç";
  return (
    <div className="flex items-center gap-1 sm:gap-1.5">
      {pathname !== "/discover" && (
        <Link href="/discover" className={`${quiet} !hidden sm:!inline-flex`}>
          <UsersThreeIcon size={15} weight="bold" aria-hidden />
          Keşfet
        </Link>
      )}
      <button
        type="button"
        onClick={toggleTheme}
        title={label}
        aria-label={label}
        className={`${quiet} w-10 cursor-pointer justify-center !px-0`}
      >
        {theme === "dark" ? <SunIcon size={18} /> : <MoonIcon size={18} />}
      </button>
      <Link href={`/login?callbackUrl=${encodeURIComponent(pathname)}`} className={quiet}>
        <SignInIcon size={15} weight="bold" className="hidden sm:block" aria-hidden />
        Giriş Yap
      </Link>
      <Link
        href="/register"
        className="inline-flex h-10 items-center gap-1.5 rounded-full bg-accent px-3.5 text-[13px] font-semibold whitespace-nowrap text-[var(--text-on-accent)] transition-colors duration-200 hover:bg-[var(--gold-light)] focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-hidden sm:px-4"
      >
        <UserPlusIcon size={15} weight="bold" className="hidden sm:block" aria-hidden />
        Kayıt Ol
      </Link>
    </div>
  );
}

/* ── Reusable nav tab: a link, so categories prefetch and open in a new tab ── */
function NavTab({
  active,
  href,
  children,
}: {
  readonly active: boolean;
  readonly href: string;
  readonly children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`group relative flex shrink-0 cursor-pointer items-baseline gap-1.5 rounded-xs px-3 pt-[9px] pb-[12px] text-[13px] font-medium whitespace-nowrap transition-colors duration-200 first:pl-0 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--gold)] focus-visible:outline-solid ${
        active
          ? "text-[var(--text-primary)]"
          : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
      }`}
    >
      {children}
      {active && (
        <motion.span
          layoutId="dn-nav-underline"
          className="absolute inset-x-3 -bottom-px h-[2px] rounded-full bg-[var(--gold)] group-first:left-0"
          transition={{ type: "spring", stiffness: 420, damping: 36 }}
        />
      )}
    </Link>
  );
}
