"use client";

import TagInput from "@/components/TagInput";
import { composerCard } from "./composer-styles";

interface TagsCardProps {
  readonly tags: string[];
  readonly category: string;
  readonly onTagsChange: (tags: string[]) => void;
  readonly onPendingChange: (text: string) => void;
}

export function TagsCard({ tags, category, onTagsChange, onPendingChange }: TagsCardProps) {
  return (
    <div className={composerCard}>
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <p className="text-[13px] font-medium text-[var(--text-secondary)]">Etiketler</p>
        <span className="text-[12.5px] text-[var(--text-muted)] tabular-nums">
          {tags.length}/10
        </span>
      </div>
      <TagInput
        value={tags}
        onChange={onTagsChange}
        category={category}
        onPendingChange={onPendingChange}
      />
    </div>
  );
}
