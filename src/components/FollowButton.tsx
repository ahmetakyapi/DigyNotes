"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { CircleNotchIcon, UserCheckIcon, UserPlusIcon } from "@phosphor-icons/react";
import { getClientErrorMessage, isAuthenticationError, requestJson } from "@/lib/client-api";

interface Props {
  username: string;
  initialIsFollowing: boolean;
  onFollowChange?: (isFollowing: boolean) => void;
  size?: "md" | "sm";
}

export default function FollowButton({
  username,
  initialIsFollowing,
  onFollowChange,
  size = "md",
}: Props) {
  const router = useRouter();
  const [isFollowing, setIsFollowing] = useState(initialIsFollowing);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setIsFollowing(initialIsFollowing);
  }, [initialIsFollowing]);

  const handleClick = async () => {
    setLoading(true);
    try {
      const method = isFollowing ? "DELETE" : "POST";
      await requestJson<{ success: boolean }>(
        "/api/follows",
        {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username }),
        },
        "Takip işlemi tamamlanamadı."
      );

      const next = !isFollowing;
      setIsFollowing(next);
      onFollowChange?.(next);
      toast.success(next ? `@${username} takip edildi` : `@${username} takipten çıkarıldı`);
    } catch (error) {
      toast.error(getClientErrorMessage(error, "Takip işlemi tamamlanamadı."));
      if (isAuthenticationError(error)) {
        router.push("/login");
      }
    } finally {
      setLoading(false);
    }
  };

  const sizeClassName = size === "sm" ? "h-9 px-3.5 text-[12.5px]" : "h-11 px-5 text-sm";

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      aria-busy={loading}
      className={`inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border font-semibold transition focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:outline-hidden disabled:cursor-wait disabled:opacity-50 ${sizeClassName} ${
        isFollowing
          ? "border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-danger/60 hover:text-danger"
          : "border-accent bg-accent text-[var(--text-on-accent)] hover:bg-[var(--gold-light)]"
      }`}
    >
      {loading ? (
        <CircleNotchIcon size={16} weight="bold" className="animate-spin" aria-hidden />
      ) : isFollowing ? (
        <UserCheckIcon size={16} weight="bold" aria-hidden />
      ) : (
        <UserPlusIcon size={16} weight="bold" aria-hidden />
      )}
      {isFollowing ? "Takipte" : "Takip Et"}
    </button>
  );
}
