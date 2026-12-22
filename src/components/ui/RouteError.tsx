"use client";

/* Every route's error.tsx: the shared empty state with a warning frame, a retry button and
   one way out. Rendered inside the app shell, so the header and tab bar stay usable. */
import type { ReactNode } from "react";
import { WarningCircleIcon } from "@phosphor-icons/react";
import { EmptyState } from "@/components/ui/EmptyState";

export function RouteError({
  title,
  description = "Sayfa beklenmedik bir hatayla karşılaştı. Tekrar deneyebilirsin.",
  reset,
  exit,
}: {
  readonly title: ReactNode;
  readonly description?: string;
  readonly reset: () => void;
  readonly exit?: { label: string; href: string };
}) {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-2xl flex-col justify-center px-4 py-10">
      <EmptyState
        headingLevel="h1"
        icon={<WarningCircleIcon size={24} weight="duotone" color="var(--danger)" />}
        title={title}
        description={description}
        primary={{ label: "Tekrar Dene", onClick: reset }}
        secondary={exit}
      />
    </main>
  );
}
