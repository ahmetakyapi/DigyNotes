"use client";
import React, { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { MagnifyingGlassIcon, XIcon, ArrowLeftIcon, UserCircleIcon } from "@phosphor-icons/react";
import { AvatarImage } from "@/components/AvatarImage";
import { OPEN_SEARCH_EVENT } from "@/components/KeyboardShortcuts";

interface UserResult {
  id: string;
  name: string;
  username: string | null;
  avatarUrl: string | null;
}

interface SearchBarProps {
  mobileMode?: "compact" | "full";
}

export function SearchBar({ mobileMode = "compact" }: SearchBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [userResults, setUserResults] = useState<UserResult[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const desktopInputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userSearchIdRef = useRef(0);
  const triggerRef = useRef<HTMLButtonElement>(null);
  /** The trigger is unmounted while the search is open, so its focus is restored on return. */
  const restoreFocusRef = useRef(false);

  // Only one input is visible: the mobile overlay below sm, the inline one from sm up
  const focusVisibleInput = useCallback((select = false) => {
    const desktop = window.matchMedia("(min-width: 640px)").matches;
    const input = desktop ? desktopInputRef.current : inputRef.current;
    input?.focus();
    if (select) input?.select();
  }, []);

  // Drops a pending or in-flight @user search so a late response can't refill the list
  const cancelUserSearch = useCallback(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    userSearchIdRef.current++;
    setUserResults([]);
    setLoadingUsers(false);
  }, []);

  useEffect(() => {
    if (open) {
      // Slight delay so the overlay renders first
      requestAnimationFrame(() => focusVisibleInput());
    } else if (restoreFocusRef.current) {
      restoreFocusRef.current = false;
      triggerRef.current?.focus({ preventScroll: true });
    }
  }, [open, focusVisibleInput]);

  useEffect(() => {
    setQuery(searchParams.get("q") ?? "");
  }, [searchParams]);

  // "S" shortcut (KeyboardShortcuts): open the search and focus the visible input
  useEffect(() => {
    const openSearch = () => {
      setOpen(true);
      // Also covers the already-open case, where the open effect doesn't re-run
      requestAnimationFrame(() => focusVisibleInput(true));
    };
    window.addEventListener(OPEN_SEARCH_EVENT, openSearch);
    return () => window.removeEventListener(OPEN_SEARCH_EVENT, openSearch);
  }, [focusVisibleInput]);

  // Close on outside click (desktop inline + mobile overlay both count as inside)
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!containerRef.current || containerRef.current.contains(target)) return;
      if (overlayRef.current?.contains(target)) return;
      cancelUserSearch();
      setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [cancelUserSearch]);

  // Lock body scroll on mobile when overlay is open
  useEffect(() => {
    if (!open) return;
    const isMobile = window.matchMedia("(max-width: 639px)").matches;
    if (!isMobile) return;

    // Save scroll position and lock body — prevents layout shift
    const scrollY = window.scrollY;
    const { style } = document.documentElement;
    style.setProperty("--scroll-lock-top", `-${scrollY}px`);
    document.documentElement.classList.add("dn-scroll-locked");

    return () => {
      document.documentElement.classList.remove("dn-scroll-locked");
      style.removeProperty("--scroll-lock-top");
      window.scrollTo(0, scrollY);
    };
  }, [open]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const searchUsers = useCallback(async (q: string) => {
    // Only the newest request may write results; older responses are dropped
    const id = ++userSearchIdRef.current;
    if (!q) {
      setUserResults([]);
      setLoadingUsers(false);
      return;
    }
    setLoadingUsers(true);
    try {
      const res = await fetch(`/api/users/search?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = await res.json();
        if (id === userSearchIdRef.current) {
          setUserResults(Array.isArray(data) ? data.slice(0, 6) : []);
        }
      }
    } catch {
      if (id === userSearchIdRef.current) setUserResults([]);
    } finally {
      if (id === userSearchIdRef.current) setLoadingUsers(false);
    }
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);

    if (val.startsWith("@")) {
      const userQuery = val.slice(1).trim();
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => searchUsers(userQuery), 300);
    } else {
      cancelUserSearch();
    }
  };

  const closeSearch = () => {
    setOpen(false);
    cancelUserSearch();
  };

  /** Closed without going anywhere (Escape, back arrow): the focus returns to "Ara". */
  const dismissSearch = () => {
    restoreFocusRef.current = true;
    closeSearch();
  };

  const handleOverlayKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      dismissSearch();
      return;
    }
    if (e.key !== "Tab") return;
    const items = overlayRef.current?.querySelectorAll<HTMLElement>("button, input, a[href]");
    if (!items?.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const buildNotesHref = useCallback(
    (q: string) => {
      const params =
        pathname === "/notes"
          ? new URLSearchParams(searchParams.toString())
          : new URLSearchParams();

      if (q.trim()) {
        params.set("q", q.trim());
      } else {
        params.delete("q");
      }

      const nextQuery = params.toString();
      return nextQuery ? `/notes?${nextQuery}` : "/notes";
    },
    [pathname, searchParams]
  );

  const runSearch = () => {
    const q = query.trim();
    if (q.startsWith("@")) {
      const username = q.slice(1).trim().replace(/^@+/, "");
      if (username) {
        router.push(`/profile/${encodeURIComponent(username)}`);
      }
      closeSearch();
      return;
    }
    if (q) {
      router.push(buildNotesHref(q));
    } else {
      router.push(buildNotesHref(""));
    }
    closeSearch();
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch();
  };

  const clear = () => {
    setQuery("");
    setUserResults([]);
    // Only an applied notes search needs a navigation; elsewhere clearing stays on the page
    if (pathname === "/notes" && searchParams.has("q")) router.push(buildNotesHref(""));
    closeSearch();
  };

  const selectUser = (username: string | null) => {
    if (!username) return;
    router.push(`/profile/${encodeURIComponent(username)}`);
    setQuery("");
    setUserResults([]);
    closeSearch();
  };

  const isUserMode = query.startsWith("@");
  const isMobileFull = mobileMode === "full";

  /* ── Trigger button (closed state) ── */
  if (!open) {
    return (
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        className={
          isMobileFull
            ? "flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-3 text-[var(--text-secondary)] transition-colors duration-200 hover:text-[var(--gold)]"
            : "flex h-10 w-10 items-center justify-center rounded-full border border-transparent text-[var(--text-secondary)] transition-colors duration-200 hover:border-[var(--border)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-hidden"
        }
        title="Ara"
        aria-label="Ara"
      >
        <MagnifyingGlassIcon size={18} />
        {isMobileFull && <span className="text-xs font-medium">Ara</span>}
      </button>
    );
  }

  /* ── Shared results content ── */
  const resultsContent = (
    <>
      {/* Notes are searched on /notes; this row says so while typing. */}
      {!isUserMode && query.trim() && (
        <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg-card)] sm:absolute sm:top-full sm:right-0 sm:left-0 sm:z-50 sm:mt-1">
          <button
            type="button"
            onClick={runSearch}
            className="flex min-h-12 w-full items-center gap-3 px-4 py-2.5 text-left transition-colors duration-200 hover:bg-[var(--bg-raised)] focus-visible:outline-offset-[-2px]"
          >
            <MagnifyingGlassIcon size={15} className="shrink-0 text-[var(--gold)]" aria-hidden />
            <span className="min-w-0 flex-1 truncate text-sm text-[var(--text-secondary)]">
              <span className="font-semibold text-[var(--text-primary)]">{query.trim()}</span> için
              notlarında ara
            </span>
          </button>
        </div>
      )}

      {/* User results */}
      {isUserMode && query.length > 1 && (
        <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--bg-card)] sm:absolute sm:top-full sm:right-0 sm:left-0 sm:z-50 sm:mt-1">
          {loadingUsers ? (
            <div className="px-4 py-3 text-sm text-[var(--text-muted)]">Aranıyor...</div>
          ) : userResults.length === 0 ? (
            <div className="px-4 py-3 text-sm text-[var(--text-muted)]">
              Kullanıcı bulunamadı. Enter ile profile gitmeyi deneyebilirsin.
            </div>
          ) : (
            userResults.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => selectUser(u.username)}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors duration-200 hover:bg-[var(--bg-raised)] active:opacity-80"
              >
                <div className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--border)] bg-[var(--bg-raised)] text-xs font-bold text-[var(--gold)]">
                  <AvatarImage
                    src={u.avatarUrl}
                    alt={u.name}
                    name={u.name}
                    size={28}
                    className="h-full w-full object-cover"
                    textClassName="text-xs font-bold text-[var(--gold)]"
                  />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                    {u.name}
                  </p>
                  {u.username && (
                    <p className="truncate text-xs text-[var(--text-muted)]">@{u.username}</p>
                  )}
                </div>
              </button>
            ))
          )}
        </div>
      )}

      {/* Hint when @ typed but no username yet */}
      {query === "@" && (
        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-4 py-3 sm:absolute sm:top-full sm:right-0 sm:left-0 sm:z-50 sm:mt-1">
          <p className="text-xs text-[var(--text-muted)]">Kullanıcı adı yazmaya başla...</p>
        </div>
      )}
    </>
  );

  /* ── Mobile: fullscreen overlay (YouTube-style) ── */
  /* ── Desktop: inline input (as before) ── */
  return (
    <>
      {/* ▸ Mobile fullscreen overlay. In a portal: the header's stacking context would keep
          it under the bottom tab bar. */}
      {createPortal(
        <div
          ref={overlayRef}
          onKeyDown={handleOverlayKeyDown}
          className="fixed inset-0 z-[60] flex flex-col bg-[var(--bg-base)] sm:hidden"
          style={{ height: "100dvh" }}
          role="dialog"
          aria-modal="true"
          aria-label="Arama"
        >
          {/* Top bar */}
          <div
            className="flex items-center gap-2 border-b border-[var(--border)] bg-[var(--bg-header)] px-3 pt-4 pb-3"
            style={{ paddingTop: "max(1rem, env(safe-area-inset-top, 1rem))" }}
          >
            <button
              type="button"
              onClick={dismissSearch}
              aria-label="Aramayı Kapat"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
            >
              <ArrowLeftIcon size={20} weight="bold" />
            </button>
            <form
              onSubmit={submit}
              className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 py-2.5"
            >
              {isUserMode ? (
                <UserCircleIcon size={14} className="shrink-0 text-[var(--gold)]" weight="bold" />
              ) : (
                <MagnifyingGlassIcon size={14} className="shrink-0 text-[var(--text-muted)]" />
              )}
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={handleChange}
                placeholder="Ara... veya @kullanıcı"
                aria-label="Notlarda ya da kullanıcılarda ara"
                data-search-input="true"
                className="min-w-0 flex-1 bg-transparent text-[16px] leading-tight text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-hidden sm:text-sm sm:leading-5"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    cancelUserSearch();
                  }}
                  aria-label="Aramayı Temizle"
                  className="-my-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--text-muted)] transition-colors hover:text-[var(--text-secondary)]"
                >
                  <XIcon size={12} />
                </button>
              )}
            </form>
          </div>

          {/* Results area */}
          <div className="flex-1 overflow-y-auto overscroll-contain px-3 py-3">
            {!query.trim() && (
              <div className="py-12 text-center">
                <MagnifyingGlassIcon size={32} className="mx-auto mb-3 text-[var(--text-faint)]" />
                <p className="text-sm text-[var(--text-muted)]">Not başlığı veya @kullanıcı ara</p>
              </div>
            )}
            {resultsContent}
          </div>
        </div>,
        document.body
      )}

      {/* ▸ Desktop inline (unchanged behaviour) */}
      <div ref={containerRef} className="relative hidden sm:block">
        <form
          onSubmit={submit}
          className={`flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-3 py-1.5 ${
            isMobileFull ? "w-full" : ""
          }`}
        >
          {isUserMode ? (
            <UserCircleIcon size={13} className="shrink-0 text-[var(--gold)]" weight="bold" />
          ) : (
            <MagnifyingGlassIcon size={13} className="shrink-0 text-[var(--text-muted)]" />
          )}
          <input
            ref={desktopInputRef}
            type="text"
            value={query}
            onChange={handleChange}
            placeholder="Ara... veya @kullanıcı"
            aria-label="Notlarda ya da kullanıcılarda ara"
            data-search-input="true"
            className={`bg-transparent text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-hidden ${
              isMobileFull ? "min-w-0 flex-1" : "w-52"
            }`}
            onKeyDown={(e) => e.key === "Escape" && dismissSearch()}
          />
          {query && (
            <button
              type="button"
              onClick={clear}
              aria-label="Aramayı Temizle"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm text-[var(--text-muted)] transition-colors duration-200 hover:text-[var(--text-secondary)]"
            >
              <XIcon size={11} />
            </button>
          )}
        </form>

        {resultsContent}
      </div>
    </>
  );
}
