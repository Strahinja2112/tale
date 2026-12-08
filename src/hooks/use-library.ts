"use client";

import { refreshShelf } from "@/features/library/shelf-updates";
import { useShelf } from "@/hooks/use-shelf";
import { readEpubMetadata } from "@/lib/epub-metadata";
import {
  deleteProgress as deleteStoredProgress,
  getBook,
  listBooks,
  listProgress,
  removeBook as removeStoredBook,
  saveCover,
} from "@/lib/storage/books";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

export function useLibrary() {
  const { books, setBooks, progress, loading } = useShelf(
    "read",

    listBooks,
    listProgress,
  );
  const coverJobs = useRef(new Set<string>());
  const manualCovers = useRef(new Set<string>());

  useEffect(() => {
    for (const book of books) {
      if (book.cover !== undefined || coverJobs.current.has(book.id)) continue;
      coverJobs.current.add(book.id);
      void getBook(book.id)
        .then(async (stored) =>
          stored ? (await readEpubMetadata(stored.file)).cover : null,
        )
        .then(async (cover) => {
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
  }, [books, setBooks]);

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
      refreshShelf("read");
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
      refreshShelf("read");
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
      refreshShelf("read");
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
    removeBook,
    deleteProgress,
    changeCover,
  };
}
