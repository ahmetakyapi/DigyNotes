import React from "react";
import { normalizeCategory } from "@/lib/categories";

export function getStatusOptions(category: string): string[] {
  const normalized = normalizeCategory(category);
  if (normalized === "movies") return ["İzlendi", "İzleniyor", "İzlenecek"];
  if (normalized === "series") return ["İzlendi", "İzleniyor", "İzlenecek"];
  if (normalized === "book") return ["Okundu", "Okunuyor", "Okunacak"];
  if (normalized === "game") return ["Tamamlandı", "Oynanıyor", "Oynanacak"];
  if (normalized === "travel") return ["Gidildi", "Planlandı"];
  return ["Tamamlandı", "Devam Ediyor", "Planlandı"];
}

const COMPLETED = ["İzlendi", "Okundu", "Tamamlandı", "Gidildi"];
const ONGOING = ["İzleniyor", "Okunuyor", "Devam Ediyor", "Oynanıyor"];

/* Two looks for two grounds, both on tokens:
   - "media": an ink pill for covers (theme-independent `--media-*` colours, it always
     sits on a picture);
   - "surface": a hairline pill for card bodies, following the theme.
   Completed = lavender dot, ongoing = apricot, planned = muted. */
const TONES = {
  media: {
    pill: "border-white/20 bg-ink/70 text-[var(--media-text-secondary)]",
    completed: "border-[rgb(var(--media-accent-rgb)/0.32)] text-[var(--media-accent-soft)]",
    ongoing: "border-[rgb(var(--media-accent-2-rgb)/0.34)] text-[var(--media-accent-2-soft)]",
    dot: [
      "bg-[var(--media-accent)]",
      "bg-[var(--media-accent-2)]",
      "bg-[var(--media-text-secondary)]",
    ],
  },
  surface: {
    pill: "border-[var(--border)] bg-[var(--bg-raised)] text-[var(--text-secondary)]",
    completed: "",
    ongoing: "",
    dot: ["bg-accent", "bg-accent-2", "bg-[var(--text-muted)]"],
  },
} as const;

interface StatusBadgeProps {
  status: string;
  size?: "sm" | "md";
  /** `media` on cover images (default), `surface` on card bodies and panels. */
  tone?: "media" | "surface";
}

export function StatusBadge({ status, size = "sm", tone = "media" }: StatusBadgeProps) {
  const t = TONES[tone];
  const kind = COMPLETED.includes(status) ? 0 : ONGOING.includes(status) ? 1 : 2;
  const textSize = size === "md" ? "text-[13px]" : "text-[12px]";
  const padding = size === "md" ? "px-2.5 py-1" : "px-2 py-0.5";
  const accent = kind === 0 ? t.completed : kind === 1 ? t.ongoing : "";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${t.pill} ${accent} ${textSize} ${padding}`}
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${t.dot[kind]}`} />
      {status}
    </span>
  );
}
