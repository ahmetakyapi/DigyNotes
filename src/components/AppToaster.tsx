"use client";
import { Toaster } from "react-hot-toast";

/* One Toaster for every route (mounted in the root layout): pages without the app shell
   (auth pages, anonymous profile/collections) toast too, and queued toasts never pile up
   to flash once the shell mounts after sign-in. */
export default function AppToaster() {
  return (
    <Toaster
      position="top-right"
      toastOptions={{
        style: {
          background: "var(--bg-card)",
          color: "var(--text-primary)",
          border: "1px solid var(--border)",
          fontSize: "14px",
          fontWeight: 500,
          borderRadius: "18px",
          padding: "12px 16px",
          boxShadow: "var(--shadow-card)",
        },
        success: { iconTheme: { primary: "var(--gold)", secondary: "var(--text-on-accent)" } },
        error: { iconTheme: { primary: "var(--danger)", secondary: "var(--bg-base)" } },
      }}
    />
  );
}
