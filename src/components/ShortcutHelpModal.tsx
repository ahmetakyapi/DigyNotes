"use client";
import { useEffect, useState, useCallback } from "react";
import { usePathname } from "next/navigation";
import {
  BookmarkSimpleIcon,
  CompassIcon,
  KeyboardIcon,
  MagnifyingGlassIcon,
  NotebookIcon,
  PaperPlaneTiltIcon,
  PencilSimpleLineIcon,
  XCircleIcon,
  type Icon,
} from "@phosphor-icons/react";
import { Dialog } from "@/components/ui/Dialog";
import { Em } from "@/components/ui/PageHeader";

const SHORTCUT_HELP_EVENT = "dn:shortcut-help";

interface Shortcut {
  key: string;
  label: string;
  icon: Icon;
}

const SHORTCUTS: Shortcut[] = [
  { key: "N", label: "Yeni Not", icon: PencilSimpleLineIcon },
  { key: "S", label: "Ara", icon: MagnifyingGlassIcon },
  { key: "H", label: "Notlarım", icon: NotebookIcon },
  { key: "F", label: "Akış", icon: PaperPlaneTiltIcon },
  { key: "D", label: "Keşfet", icon: CompassIcon },
  { key: "B", label: "Kaydettiklerim", icon: BookmarkSimpleIcon },
  { key: "?", label: "Bu Pencere", icon: KeyboardIcon },
  { key: "Esc", label: "Kapat", icon: XCircleIcon },
];

export default function ShortcutHelpModal() {
  const [open, setOpen] = useState(false);

  const toggle = useCallback(() => setOpen((prev) => !prev), []);

  useEffect(() => {
    window.addEventListener(SHORTCUT_HELP_EVENT, toggle);
    return () => window.removeEventListener(SHORTCUT_HELP_EVENT, toggle);
  }, [toggle]);

  // A shortcut pressed here navigates; the window doesn't follow to the next page.
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);

  const close = useCallback(() => setOpen(false), []);

  return (
    <Dialog
      open={open}
      onClose={close}
      closeLabel="Kısayol yardımını kapat"
      size="md"
      icon={<KeyboardIcon size={32} weight="duotone" />}
      title={
        <>
          Klavye <Em>Kısayolları</Em>
        </>
      }
      description="Bir metin alanında yazmıyorken tek tuşla git."
    >
      <ul data-shortcut-help className="grid gap-2 sm:grid-cols-2">
        {SHORTCUTS.map(({ key, label, icon: Icon }) => (
          <li
            key={key}
            className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--bg-raised)] py-2.5 pr-2.5 pl-3.5"
          >
            <Icon size={19} weight="duotone" aria-hidden className="shrink-0 text-[var(--gold)]" />
            <span className="min-w-0 flex-1 text-[13.5px] font-medium text-[var(--text-primary)]">
              {label}
            </span>
            <kbd className="flex h-9 min-w-9 items-center justify-center rounded-[10px] border border-b-[3px] border-[var(--border)] bg-[var(--bg-card)] px-2 font-sans text-[13px] font-bold text-[var(--text-primary)]">
              {key}
            </kbd>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
