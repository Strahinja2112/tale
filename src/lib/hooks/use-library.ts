"use client";

import { readEpubMetadata } from "@/lib/epub-metadata";
import {
  deleteProgress as deleteStoredProgress,
  listBooks,
  listProgress,
  removeBook as removeStoredBook,
  saveCover,
  type StoredBook,
} from "@/lib/storage/books";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

export function useLibrary() {
  const [books, setBooks] = useState<StoredBook[]>([]);
  const [progress, setProgress] = useState<
    Awaited<ReturnType<typeof listProgress>>
  >(new Map());
  const [loading, setLoading] = useState(true);
  const coverJobs = useRef(new Set<string>());
  const manualCovers = useRef(new Set<string>());

  async function refresh() {
    try {
      const [storedBooks, savedIds] = await Promise.all([
        listBooks(),
        listProgress(),
      ]);
      setBooks(storedBooks);
      setProgress(savedIds);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not open your library.",
        { description: "Refresh the page and try again." },
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // IndexedDB reads finish before refresh updates React state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, []);

  useEffect(() => {
    const onLibraryUpdated = () => void refresh();
    window.addEventListener("tale:library-updated", onLibraryUpdated);
    return () =>
      window.removeEventListener("tale:library-updated", onLibraryUpdated);
  }, []);

  useEffect(() => {
    for (const book of books) {
      if (book.cover !== undefined || coverJobs.current.has(book.id)) continue;
      coverJobs.current.add(book.id);
      void readEpubMetadata(book.file)
        .then(async ({ cover }) => {
          if (manualCovers.current.has(book.id)) return;
          await saveCover(book.id, cover);
          setBooks((current) =>
            current.map((item) =>
              item.id === book.id ? { ...item, cover } : item,
            ),
          );
        })
        .catch(() => {
          if (manualCovers.current.has(book.id)) return;
          setBooks((current) =>
            current.map((item) =>
              item.id === book.id ? { ...item, cover: null } : item,
            ),
          );
        })
        .finally(() => coverJobs.current.delete(book.id));
    }
  }, [books]);

  async function changeCover(id: string, file: File) {
    try {
      if (
        !file.type.startsWith("image/") ||
        !file.size ||
        file.size > 20_000_000
      )
        throw new Error("Choose an image under 20 MB.");
      manualCovers.current.add(id);
      await saveCover(id, file);
      setBooks((current) =>
        current.map((book) =>
          book.id === id ? { ...book, cover: file } : book,
        ),
      );
      toast.success("Book cover updated.");
      return true;
    } catch (error) {
      manualCovers.current.delete(id);
      toast.error(
        error instanceof Error ? error.message : "Could not update book cover.",
      );
      return false;
    }
  }

  async function removeBook(id: string) {
    try {
      await removeStoredBook(id);
      await refresh();
      toast.success("Book removed.", {
        description: "It has been removed from your library.",
      });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not remove this book.",
        { description: "Please try again." },
      );
    }
  }

  async function deleteProgress(id: string) {
    try {
      await deleteStoredProgress(id);
      await refresh();
      toast.success("Reading progress deleted.");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not delete reading progress.",
      );
    }
  }

  return {
    books,
    progress,
    loading,
    refresh,
    removeBook,
    deleteProgress,
    changeCover,
  };
}
