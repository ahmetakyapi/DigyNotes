"use client";
import React from "react";
import Link from "next/link";
import { NavigationArrowIcon, StarIcon, UsersThreeIcon } from "@phosphor-icons/react";

interface DesktopGlobalNavProps {
  readonly isFeed: boolean;
  readonly isRecommended: boolean;
  readonly isDiscover: boolean;
}

export function DesktopGlobalNav({ isFeed, isRecommended, isDiscover }: DesktopGlobalNavProps) {
  return (
    <div className="flex shrink-0 items-center gap-0.5 px-1">
      <NavLink href="/feed" active={isFeed} icon={<NavigationArrowIcon size={11} />}>
        Akış
      </NavLink>
      <NavLink href="/recommended" active={isRecommended} icon={<StarIcon size={11} />}>
        Öneriler
      </NavLink>
      <NavLink href="/discover" active={isDiscover} icon={<UsersThreeIcon size={11} />}>
        Keşfet
      </NavLink>
    </div>
  );
}

function NavLink({
  href,
  active,
  icon,
  children,
}: {
  readonly href: string;
  readonly active: boolean;
  readonly icon: React.ReactNode;
  readonly children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`flex shrink-0 items-center gap-1.5 border-b-2 px-2.5 pt-[10px] pb-[11px] text-[13px] font-medium whitespace-nowrap transition-colors duration-200 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--gold)] focus-visible:outline-solid ${
        active
          ? "border-[var(--gold)] text-[var(--text-primary)]"
          : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]"
      }`}
    >
      {icon}
      {children}
    </Link>
  );
}
