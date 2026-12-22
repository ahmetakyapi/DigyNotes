/* One look for every field of the note form (/new-post and /posts/[id]/edit). 16px text on
   phones keeps iOS from zooming into the field. */
export const composerInput =
  "w-full rounded-xl border border-[var(--border)] bg-[var(--bg-raised)] px-3.5 py-2.5 text-[16px] sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors duration-200 ease-out-expo focus:outline-hidden focus:border-accent focus:ring-2 focus:ring-accent/25 focus:bg-[var(--bg-card)]";
export const composerLabel = "mb-2 block text-[13px] font-medium text-[var(--text-secondary)]";
export const composerCard =
  "rounded-[24px] border border-[var(--border)] bg-[var(--bg-card)] p-5 sm:p-6";
export const composerHint = "mt-2 text-[12.5px] leading-5 text-[var(--text-muted)]";
export const composerHeading =
  "text-xl font-bold tracking-[-0.02em] text-[var(--text-primary)] [text-wrap:balance]";

const flash = "border-accent/50 ring-2 ring-accent/40";
const invalidRing = "border-danger/70 ring-1 ring-danger/30";

/** `flashed`: just filled by the search. `invalid` wins, it needs the writer. */
export function composerInputClass(state: { flashed?: boolean; invalid?: boolean } = {}) {
  if (state.invalid) return `${composerInput} ${invalidRing}`;
  return state.flashed ? `${composerInput} ${flash}` : composerInput;
}
