"use client";

import { shelfUpdates } from "@/features/library/shelf-updates";
import { useEffect, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";

const initialRevision = () => 0;

export function useShelf<Book, Progress>(
  shelf: keyof typeof shelfUpdates,
  listBooks: () => Promise<Book[]>,
  listProgress: () => Promise<Map<IDBValidKey, Progress>>,
) {
  const updates = shelfUpdates[shelf];
  const revision = useSyncExternalStore(
    updates.subscribe,
    updates.getRevision,
    initialRevision,
  );
  const [books, setBooks] = useState<Book[]>([]);
  const [progress, setProgress] = useState(new Map<IDBValidKey, Progress>());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const isCurrent = () => !cancelled && revision === updates.getRevision();

    void Promise.all([listBooks(), listProgress()])
      .then(([books, progress]) => {
        if (!isCurrent()) return;
        setBooks(books);
        setProgress(progress);
      })
      .catch(() => {
        if (isCurrent()) toast.error("Could not open your library.");
      })
      .finally(() => {
        if (isCurrent()) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [listBooks, listProgress, revision, updates]);

  return { books, setBooks, progress, loading };
}
