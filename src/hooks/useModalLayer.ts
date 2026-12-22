import { useEffect, useRef } from "react";
import { createModalStack } from "@/lib/modal-stack";

const stack = createModalStack(() => {
  const previous = document.body.style.overflow;
  document.body.style.overflow = "hidden";
  return () => {
    document.body.style.overflow = previous;
  };
});

/** Scroll lock and Escape for anything modal; both know about the layers around it. */
export function useModalLayer(open: boolean, onEscape: () => void, busy = false) {
  const latest = useRef({ onEscape, busy });
  useEffect(() => {
    latest.current = { onEscape, busy };
  });

  useEffect(() => {
    if (!open) return;
    const id = Symbol("modal");
    const close = stack.open(id);
    const onKeyDown = (event: KeyboardEvent) => {
      // `defaultPrevented`: the layer above has just closed on this same key press.
      if (event.key !== "Escape" || event.defaultPrevented || !stack.isTop(id)) return;
      event.preventDefault();
      if (!latest.current.busy) latest.current.onEscape();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      close();
    };
  }, [open]);
}
