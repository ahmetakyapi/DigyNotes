"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { ArrowClockwiseIcon, UsersThreeIcon } from "@phosphor-icons/react";
import FollowButton from "@/components/FollowButton";
import { AvatarImage } from "@/components/AvatarImage";
import { Dialog } from "@/components/ui/Dialog";
import { Em } from "@/components/ui/PageHeader";

interface FollowUser {
  id: string;
  name: string;
  username: string | null;
  bio: string | null;
  avatarUrl: string | null;
  /* null for private accounts: their own card shows no count either. */
  postCount: number | null;
  isFollowing: boolean;
  isSelf: boolean;
}

interface FollowListModalProps {
  username: string;
  type: "followers" | "following";
  onClose: () => void;
  onUserFollowChange?: (payload: { username: string; isFollowing: boolean }) => void;
}

export default function FollowListModal({
  username,
  type,
  onClose,
  onUserFollowChange,
}: FollowListModalProps) {
  // Guests see the list without follow buttons: a signed-out follow would only bounce
  // off the login redirect. The API's isSelf already hides the viewer's own row.
  const { status: sessionStatus } = useSession();
  const isSignedIn = sessionStatus === "authenticated";
  const [users, setUsers] = useState<FollowUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const subtitle =
    type === "followers" ? "Bu profili takip eden kişiler." : "Bu profilin takip ettiği kişiler.";

  const load = useCallback(() => {
    setLoading(true);
    setError(false);
    fetch(`/api/users/${username}/${type}`)
      .then((r) => {
        if (!r.ok) throw new Error("fetch failed");
        return r.json();
      })
      .then((data) => {
        setUsers(data.users ?? []);
        setLoading(false);
      })
      .catch(() => {
        setError(true);
        setLoading(false);
      });
  }, [username, type]);

  useEffect(() => {
    load();
  }, [load]);

  const faces = users.slice(0, 4);

  return (
    <Dialog
      open
      onClose={onClose}
      closeLabel="Listeyi kapat"
      icon={<UsersThreeIcon size={faces.length > 0 ? 20 : 30} weight="duotone" />}
      title={
        type === "followers" ? (
          <Em>Takipçiler</Em>
        ) : (
          <>
            Takip <Em>Edilenler</Em>
          </>
        )
      }
      description={subtitle}
      visual={
        faces.length > 0 ? (
          <div aria-hidden className="flex justify-center">
            {faces.map((face, index) => (
              <span
                key={face.id}
                className={`flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border border-[var(--border)] bg-[var(--bg-raised)] ring-4 ring-[var(--bg-card)] ${index > 0 ? "-ml-5" : ""}`}
              >
                <AvatarImage
                  src={face.avatarUrl}
                  alt=""
                  name={face.name}
                  size={64}
                  className="h-full w-full object-cover"
                  textClassName="text-xl font-bold text-accent"
                />
              </span>
            ))}
          </div>
        ) : undefined
      }
    >
      <div className="-mx-2">
        {loading ? (
          <div className="space-y-3 p-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="h-10 w-10 animate-pulse rounded-full bg-[var(--bg-raised)]" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3 w-28 animate-pulse rounded-sm bg-[var(--bg-raised)]" />
                  <div className="h-2.5 w-20 animate-pulse rounded-sm bg-[var(--bg-raised)]" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="py-12 text-center">
            <p className="mb-3 text-sm text-[var(--text-muted)]">Liste yüklenemedi.</p>
            <button
              type="button"
              onClick={load}
              className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-[var(--border)] px-4 text-[13px] font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--text-muted)]"
            >
              <ArrowClockwiseIcon size={14} weight="bold" aria-hidden />
              Tekrar Dene
            </button>
          </div>
        ) : users.length === 0 ? (
          <div className="flex flex-col items-center py-10 text-center">
            <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg-raised)] text-[var(--gold)]">
              <UsersThreeIcon size={22} weight="duotone" aria-hidden />
            </span>
            <p className="text-sm text-[var(--text-secondary)]">
              {type === "followers" ? "Henüz takipçi yok." : "Henüz kimse takip edilmiyor."}
            </p>
          </div>
        ) : (
          <ul className="space-y-0.5">
            {users.map((u) => (
              <li key={u.id}>
                <div className="flex items-center gap-3 rounded-2xl px-3 py-3 transition-colors hover:bg-[var(--bg-raised)]">
                  <Link
                    href={u.username ? `/profile/${u.username}` : "#"}
                    onClick={onClose}
                    className="flex min-w-0 flex-1 items-center gap-3"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--border)] bg-[var(--bg-raised)]">
                      <AvatarImage
                        src={u.avatarUrl}
                        alt={u.name}
                        name={u.name}
                        size={40}
                        className="h-full w-full object-cover"
                        textClassName="text-sm font-semibold text-accent"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                          {u.name}
                        </p>
                        {u.postCount !== null && (
                          <span className="shrink-0 text-[12px] text-[var(--text-muted)]">
                            {u.postCount} not
                          </span>
                        )}
                      </div>
                      {u.username && (
                        <p className="text-xs text-[var(--text-muted)]">@{u.username}</p>
                      )}
                      {u.bio && (
                        <p className="mt-1 line-clamp-2 text-xs leading-5 text-[var(--text-muted)]">
                          {u.bio}
                        </p>
                      )}
                    </div>
                  </Link>
                  {isSignedIn && u.username && !u.isSelf && (
                    <FollowButton
                      username={u.username}
                      initialIsFollowing={u.isFollowing}
                      size="sm"
                      onFollowChange={(isFollowing) => {
                        setUsers((prev) =>
                          prev.map((entry) =>
                            entry.id === u.id ? { ...entry, isFollowing } : entry
                          )
                        );
                        onUserFollowChange?.({ username: u.username!, isFollowing });
                      }}
                    />
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Dialog>
  );
}
