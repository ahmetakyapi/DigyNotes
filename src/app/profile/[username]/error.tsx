"use client";

import { Em } from "@/components/ui/PageHeader";
import { RouteError } from "@/components/ui/RouteError";

export default function ProfileError({ reset }: { reset: () => void }) {
  return (
    <RouteError
      title={
        <>
          Profil <Em>Açılamadı</Em>
        </>
      }
      reset={reset}
      exit={{ label: "Keşfet'e Git", href: "/discover" }}
    />
  );
}
