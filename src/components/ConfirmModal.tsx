"use client";

import type { ReactNode } from "react";
import { ArrowUUpLeftIcon, CheckIcon, CircleNotchIcon, TrashIcon } from "@phosphor-icons/react";
import { Dialog, dialogButton } from "@/components/ui/Dialog";

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: ReactNode;
  message: ReactNode;
  /** What the question is about: covers (`DialogCovers`), a quoted comment … */
  visual?: ReactNode;
  children?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "default";
  /** While the confirmed action runs: both buttons are disabled and the modal stays open. */
  isLoading?: boolean;
}

/** Yes/no question. The cancel button comes first, so it takes the initial focus. */
export function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  visual,
  children,
  confirmLabel = "Sil",
  cancelLabel = "Vazgeç",
  variant = "danger",
  isLoading = false,
}: Readonly<ConfirmModalProps>) {
  const danger = variant === "danger";
  const Icon = danger ? TrashIcon : CheckIcon;
  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      busy={isLoading}
      tone={danger ? "danger" : "accent"}
      icon={<Icon size={visual ? 18 : 28} weight={visual ? "fill" : "duotone"} />}
      visual={visual}
      title={title}
      description={message}
      footer={
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className={dialogButton.quiet}
          >
            <ArrowUUpLeftIcon size={16} weight="bold" aria-hidden />
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className={danger ? dialogButton.danger : dialogButton.accent}
          >
            {isLoading ? (
              <CircleNotchIcon size={16} weight="bold" className="animate-spin" aria-hidden />
            ) : (
              <Icon size={16} weight="bold" aria-hidden />
            )}
            {confirmLabel}
          </button>
        </div>
      }
    >
      {children}
    </Dialog>
  );
}
