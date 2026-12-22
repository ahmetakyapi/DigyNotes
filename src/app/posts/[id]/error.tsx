"use client";

import { Em } from "@/components/ui/PageHeader";
import { RouteError } from "@/components/ui/RouteError";

export default function PostError({ reset }: { reset: () => void }) {
  return (
    <RouteError
      title={
        <>
          Not <Em>Açılamadı</Em>
        </>
      }
      reset={reset}
      exit={{ label: "Notlarıma Dön", href: "/notes" }}
    />
  );
}
