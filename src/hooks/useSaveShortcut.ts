import { useEffect, useRef } from "react";

/**
 * Ctrl/Cmd+Enter saves the form, also while the caret is in the editor. Not Ctrl+S: people
 * press that out of habit half way through, and saving here publishes the note.
 */
export function useSaveShortcut(onSave: () => void, enabled: boolean) {
  const saveRef = useRef(onSave);
  useEffect(() => {
    saveRef.current = onSave;
  });

  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return;
      if (event.key !== "Enter") return;
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) saveRef.current();
    };
    // Capture: Quill would otherwise take the key first.
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [enabled]);
}
