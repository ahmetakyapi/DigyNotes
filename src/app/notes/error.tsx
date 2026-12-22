"use client";

import { Em } from "@/components/ui/PageHeader";
import { RouteError } from "@/components/ui/RouteError";

export default function NotesError({ reset }: { reset: () => void }) {
  return (
    <RouteError
      title={
        <>
          Notların <Em>Yüklenemedi</Em>
        </>
      }
      reset={reset}
      exit={{ label: "Yeni Not Ekle", href: "/new-post" }}
    />
  );
}
