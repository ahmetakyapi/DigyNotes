"use client";

import { useEffect, useRef } from "react";
import ReactQuill, { type Quill } from "react-quill-new";

export interface NoteEditorProps {
  readonly id: string;
  readonly value: string;
  /** `source` is "user" for typing, paste and the toolbar, "api" for Quill's own rewrite. */
  readonly onChange: (value: string, delta: unknown, source: string) => void;
}

const MAX_LIST_DEPTH = 3;

const TOOLBAR_NAMES: Record<string, string> = {
  ".ql-bold": "Kalın",
  ".ql-italic": "Eğik",
  ".ql-underline": "Altı çizili",
  ".ql-link": "Bağlantı ekle",
  '.ql-list[value="ordered"]': "Numaralı liste",
  '.ql-list[value="bullet"]': "Madde işaretli liste",
  ".ql-clean": "Biçimi temizle",
};

type KeyContext = { collapsed: boolean; offset: number; format: { indent?: number } };

/* Quill's own Tab types a tab character, so the keyboard could never leave the editor and
   reach "Notu Kaydet". Here Tab only nests a list item from its first character; everywhere
   else (and once an item is nested as deep as it goes) the browser moves on to the next field. */
function nestListItem(step: 1 | -1) {
  return {
    key: "Tab",
    shiftKey: step === -1,
    format: ["list"],
    handler(this: { quill: Quill }, _range: unknown, context: KeyContext) {
      const depth = context.format.indent ?? 0;
      const canMove = step === 1 ? depth < MAX_LIST_DEPTH : depth > 0;
      if (!context.collapsed || context.offset !== 0 || !canMove) return true;
      this.quill.format("indent", step === 1 ? "+1" : "-1", "user");
      return false;
    },
  };
}

const MODULES = {
  keyboard: {
    bindings: {
      tab: null,
      "remove tab": null,
      "indent code-block": null,
      "outdent code-block": null,
      indent: nestListItem(1),
      outdent: nestListItem(-1),
    },
  },
};

/* Everything Quill knows except `formula` and `video`: their HTML export doesn't escape its
   value (GHSA-v3m3-f69x-jf25, no patched release) and notes never keep either of them. */
const FORMATS = [
  "align",
  "background",
  "blockquote",
  "bold",
  "code",
  "code-block",
  "color",
  "direction",
  "font",
  "header",
  "image",
  "indent",
  "italic",
  "link",
  "list",
  "script",
  "size",
  "strike",
  "table",
  "underline",
];

/** Quill for the note form. Its editable area has no name of its own for screen readers. */
export default function NoteEditor({ id, value, onChange }: NoteEditorProps) {
  const quillRef = useRef<ReactQuill>(null);

  useEffect(() => {
    const root = quillRef.current?.getEditor().root;
    root?.setAttribute("role", "textbox");
    root?.setAttribute("aria-multiline", "true");
    root?.setAttribute("aria-label", "Not içeriği");
    // Quill's heading picker is an unnamed span with role="button".
    const editor = root?.closest(".quill");
    editor?.querySelector(".ql-header .ql-picker-label")?.setAttribute("aria-label", "Yazı stili");
    // Quill names its buttons in English ("bold", "list: ordered").
    for (const [selector, name] of Object.entries(TOOLBAR_NAMES)) {
      const button = editor?.querySelector(`.ql-toolbar ${selector}`);
      button?.setAttribute("aria-label", name);
      button?.setAttribute("title", name);
    }
  }, []);

  return (
    <ReactQuill
      ref={quillRef}
      id={id}
      theme="snow"
      modules={MODULES}
      formats={FORMATS}
      value={value}
      onChange={onChange}
    />
  );
}
