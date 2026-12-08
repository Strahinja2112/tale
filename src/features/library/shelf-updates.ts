type Shelf = "read" | "listen";

function createShelfUpdates() {
  let revision = 0;
  const listeners = new Set<() => void>();

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getRevision: () => revision,
    refresh() {
      revision += 1;
      for (const listener of listeners) listener();
    },
  };
}

export const shelfUpdates = {
  read: createShelfUpdates(),
  listen: createShelfUpdates(),
} satisfies Record<Shelf, ReturnType<typeof createShelfUpdates>>;

export function refreshShelf(shelf: Shelf) {
  shelfUpdates[shelf].refresh();
}
