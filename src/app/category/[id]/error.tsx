"use client";

import { Em } from "@/components/ui/PageHeader";
import { RouteError } from "@/components/ui/RouteError";

export default function CategoryError({ reset }: { reset: () => void }) {
  return (
    <RouteError
      title={
        <>
          Kategori <Em>Yüklenemedi</Em>
        </>
      }
      reset={reset}
      exit={{ label: "Notlarıma Dön", href: "/notes" }}
    />
  );
}
