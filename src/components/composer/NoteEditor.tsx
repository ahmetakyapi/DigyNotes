"use client";

import { useEffect, useRef } from "react";
import ReactQuill from "react-quill-new";

export interface NoteEditorProps {
  readonly id: string;
  readonly value: string;
  /** `source` is "user" for typing, paste and the toolbar, "api" for Quill's own rewrite. */
  readonly onChange: (value: string, delta: unknown, source: string) => void;
}

/** Quill for the note form. Its editable area has no name of its own for screen readers. */
export default function NoteEditor({ id, value, onChange }: NoteEditorProps) {
  const quillRef = useRef<ReactQuill>(null);

  useEffect(() => {
    const root = quillRef.current?.getEditor().root;
    root?.setAttribute("role", "textbox");
    root?.setAttribute("aria-multiline", "true");
    root?.setAttribute("aria-label", "Not içeriği");
    // Quill's heading picker is an unnamed span with role="button".
    root
      ?.closest(".quill")
      ?.querySelector(".ql-header .ql-picker-label")
      ?.setAttribute("aria-label", "Yazı stili");
  }, []);

  return <ReactQuill ref={quillRef} id={id} theme="snow" value={value} onChange={onChange} />;
}
