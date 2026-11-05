/*
  Shared-element names for React <ViewTransition> (Next 16 App Router, no flag needed).
  A note's cover carries the same name on its card and on the note page, so opening a
  note grows the card's picture into the hero (and back). A name must be unique on a
  page at any moment: render it only where one copy of the note can be on screen.
  The morph's timing lives in globals.css (`::view-transition-group(.dn-cover)`).
*/
export function noteCoverTransitionName(postId: string): string {
  return `note-cover-${postId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
}
