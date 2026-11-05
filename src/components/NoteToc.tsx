"use client";

import { useEffect, useRef, useState, type MouseEvent, type RefObject } from "react";

/*
  LAYOUT: vertical "in this note" rail for long notes, sticky in the left margin on wide
  screens (xl+); hidden below that, where the margin is too narrow. A hairline runs down
  the left edge and fills with the accent as the note is read; the active heading's row
  gets a short accent tick and full-strength text.
  BEHAVIOUR (adapted from dev-starter `snippets/ui/toc-nav.tsx`): headings come from the
  note body itself (Quill HTML has no ids, so each <h2> gets a stable `bolum-n` id on
  mount); IntersectionObserver picks the active one, no scroll listener. A click
  scrolls smoothly (instantly under reduced motion), focuses the heading and updates
  `#hash`. Fewer than three headings → nothing renders.
  MOTION: the fill line is a CSS scroll timeline (`dn-toc-fill`), transform only.
*/

type Section = { id: string; label: string };

export function NoteToc({
  articleRef,
  contentKey,
}: {
  readonly articleRef: RefObject<HTMLElement | null>;
  /** Changes when the note body changes, so the headings are read again. */
  readonly contentKey: string;
}) {
  const [sections, setSections] = useState<Section[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const pinned = useRef<string | null>(null);

  useEffect(() => {
    const root = articleRef.current;
    if (!root) return;
    const found: Section[] = [];
    root.querySelectorAll("h2").forEach((h, i) => {
      const label = h.textContent?.trim();
      if (!label) return;
      if (!h.id) h.id = `bolum-${i + 1}`;
      found.push({ id: h.id, label });
    });
    setSections(found.length >= 3 ? found : []);
    setActive(found[0]?.id ?? null);
  }, [articleRef, contentKey]);

  useEffect(() => {
    if (sections.length === 0) return;
    const seen = new Map<string, boolean>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set(e.target.id, e.isIntersecting);
        if (pinned.current && seen.get(pinned.current)) {
          setActive(pinned.current);
          return;
        }
        pinned.current = null;
        const current = sections.find((s) => seen.get(s.id));
        if (current) setActive(current.id);
      },
      { rootMargin: "-120px 0px -55% 0px" }
    );
    for (const s of sections) {
      const el = document.getElementById(s.id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, [sections]);

  function go(event: MouseEvent<HTMLAnchorElement>, id: string) {
    const el = document.getElementById(id);
    if (!el) return;
    event.preventDefault();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
    el.focus({ preventScroll: true });
    history.replaceState(null, "", `#${id}`);
    pinned.current = id;
    setActive(id);
  }

  if (sections.length === 0) return null;

  return (
    <nav
      aria-label="Bu Notta"
      className="dn-fade-in pointer-events-auto sticky top-32 hidden w-full xl:block"
    >
      <p className="mb-4 text-[12.5px] font-medium text-[var(--text-muted)]">Bu Notta</p>
      <div className="relative">
        <span aria-hidden className="absolute inset-y-0 left-0 w-px bg-[var(--border)]" />
        <span
          aria-hidden
          className="dn-toc-fill absolute inset-y-0 left-0 w-px origin-top bg-[var(--gold)]"
        />
        <ul className="space-y-0.5">
          {sections.map((s, i) => {
            const on = s.id === active;
            return (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  aria-current={on ? "location" : undefined}
                  onClick={(event) => go(event, s.id)}
                  className={`group relative flex items-baseline gap-2.5 rounded-r-lg py-1.5 pr-2 pl-4 text-[13px] leading-snug transition-colors focus-visible:ring-2 focus-visible:ring-[var(--gold)]/50 focus-visible:outline-none ${
                    on
                      ? "font-medium text-[var(--text-primary)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
                  }`}
                >
                  <span
                    aria-hidden
                    className={`absolute top-1/2 left-0 h-4 w-[2px] -translate-y-1/2 rounded-full bg-[var(--gold)] transition-[opacity,transform] duration-300 ${
                      on ? "scale-y-100 opacity-100" : "scale-y-0 opacity-0"
                    }`}
                  />
                  <span className="dn-mono shrink-0 text-[11px] text-[var(--text-muted)] tabular-nums">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="line-clamp-2">{s.label}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
