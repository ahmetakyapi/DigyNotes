/**
 * Open modal layers, bottom to top. Only the top one answers Escape, and the page scroll
 * is locked by the first and released by the last: a dialog restoring the value it had
 * read itself brought the lock of the dialog below back for good (ERR-UI-020).
 */
export interface ModalStack {
  /** Adds a layer; the returned function removes it (safe to call twice). */
  open: (id: symbol) => () => void;
  isTop: (id: symbol) => boolean;
}

export function createModalStack(lock: () => () => void): ModalStack {
  const layers: symbol[] = [];
  let unlock: (() => void) | null = null;
  return {
    open(id) {
      if (layers.length === 0) unlock = lock();
      layers.push(id);
      return () => {
        const index = layers.indexOf(id);
        if (index === -1) return;
        layers.splice(index, 1);
        if (layers.length > 0) return;
        unlock?.();
        unlock = null;
      };
    },
    isTop: (id) => layers.at(-1) === id,
  };
}
