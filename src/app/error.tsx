"use client";

import { Em } from "@/components/ui/PageHeader";
import { RouteError } from "@/components/ui/RouteError";

export default function AppError({ reset }: { reset: () => void }) {
  return (
    <RouteError
      title={
        <>
          Bir Şeyler <Em>Ters Gitti</Em>
        </>
      }
      reset={reset}
      exit={{ label: "Notlarıma Dön", href: "/notes" }}
    />
  );
}
