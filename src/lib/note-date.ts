/*
  `Post.date` is a free string the author picks, usually `YYYY-MM-DD`. Lists, cards and
  the note page spell it out ("5 Kasım 2026", full month: it reads as a sentence);
  anything that isn't a valid calendar day is shown as typed. The day is formatted in
  UTC because it is a calendar date, not an instant: no zone may move it, and the
  server and the browser print the same text (hydration).
*/
const NOTE_DATE = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export function formatNoteDate(value: string | null | undefined): string {
  if (!value) return "";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return value;
  const [, y, m, d] = match.map(Number);
  const time = Date.UTC(y, m - 1, d);
  const date = new Date(time);
  // Reject roll-overs such as 2026-02-31 → 3 March.
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) {
    return value;
  }
  return NOTE_DATE.format(date);
}
