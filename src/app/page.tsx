"use client";

import { useEffect, useRef, useState } from "react";
import { addBook, listBooks, removeBook, saveCover, type StoredBook } from "@/lib/books";
import { readEpubMetadata } from "@/lib/epub-metadata";
import Reader from "@/components/reader";
import { useTheme } from "next-themes";

function BookCover({ book }: { book: StoredBook }) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!book.cover) { setUrl(undefined); return; }
    const objectUrl = URL.createObjectURL(book.cover);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [book.cover]);
  return (
    <div className="flex h-44 items-center justify-center overflow-hidden rounded-lg bg-muted px-5 text-center font-serif text-xl text-foreground">
      {url ? <img src={url} alt="" className="h-full w-full object-contain" /> : book.title}
    </div>
  );
}

export default function Home() {
  const { resolvedTheme, setTheme } = useTheme();
  const [books, setBooks] = useState<StoredBook[]>([]);
  const [active, setActive] = useState<StoredBook | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const coverJobs = useRef(new Set<string>());

  async function refresh() {
    try { setBooks(await listBooks()); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Could not open your library."); }
  }

  useEffect(() => { void refresh(); }, []);

  useEffect(() => {
    for (const book of books) {
      if (book.cover !== undefined || coverJobs.current.has(book.id)) continue;
      coverJobs.current.add(book.id);
      void readEpubMetadata(book.file).then(async ({ cover }) => {
        await saveCover(book.id, cover);
        setBooks((current) => current.map((item) => item.id === book.id ? { ...item, cover } : item));
      }).catch(() => {
        setBooks((current) => current.map((item) => item.id === book.id ? { ...item, cover: null } : item));
      }).finally(() => coverJobs.current.delete(book.id));
    }
  }, [books]);

  async function importBook(file?: File) {
    if (!file) return;
    setBusy(true);
    setMessage("");
    try {
      if (!file.name.toLowerCase().endsWith(".epub") || file.size < 4) throw new Error("Choose an EPUB file.");
      const data = await file.arrayBuffer();
      const signature = new Uint8Array(data, 0, 4);
      if (signature[0] !== 0x50 || signature[1] !== 0x4b || signature[2] !== 0x03 || signature[3] !== 0x04) throw new Error("This file is not a valid EPUB archive.");
      const metadata = await readEpubMetadata(file);
      await addBook(file, metadata.title || file.name.replace(/\.epub$/i, ""), metadata.author, metadata.cover);
      await refresh();
      setMessage(`Added ${file.name}.`);
      void navigator.storage?.persist?.().catch(() => {});
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not import this EPUB.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  async function deleteBook(book: StoredBook) {
    if (!window.confirm(`Remove “${book.title}” and its reading progress from this device?`)) return;
    try { await removeBook(book.id); await refresh(); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Could not remove this book."); }
  }

  if (active) return <Reader book={active} onClose={() => { setActive(null); void refresh(); }} />;

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-5 py-10 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-5 border-b pb-8">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-muted-foreground">Tale</p>
          <h1 className="mt-2 font-serif text-4xl tracking-tight sm:text-5xl">Your library</h1>
          <p className="mt-3 text-muted-foreground">A quiet place for the books you bring.</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")} className="min-h-11 rounded-lg border border-primary/70 px-4 text-sm hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring">
            {resolvedTheme === "dark" ? "Light mode" : "Dark mode"}
          </button>
          <label className="inline-flex min-h-11 cursor-pointer items-center rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring hover:opacity-85">
            {busy ? "Adding…" : "Add EPUB"}
            <input ref={input} type="file" accept=".epub,application/epub+zip" className="sr-only" disabled={busy} onChange={(event) => void importBook(event.target.files?.[0])} />
          </label>
        </div>
      </header>
      <p role="status" aria-live="polite" className="mt-5 min-h-6 text-sm text-muted-foreground">{message}</p>
      {books.length ? (
        <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {books.map((book) => (
            <li key={book.id} className="rounded-2xl border bg-card p-5 shadow-sm">
              <BookCover book={book} />
              <h2 className="mt-5 break-words font-serif text-xl">{book.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{book.author || "Unknown author"}</p>
              <div className="mt-5 flex gap-2">
                <button type="button" onClick={() => setActive(book)} className="min-h-11 rounded-lg bg-primary px-4 text-sm text-primary-foreground focus-visible:outline-2 focus-visible:outline-ring">Read</button>
                <button type="button" onClick={() => void deleteBook(book)} className="min-h-11 rounded-lg border border-primary/70 px-4 text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring">Remove</button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <section className="mt-8 rounded-2xl border border-dashed px-6 py-16 text-center">
          <h2 className="font-serif text-2xl">Your shelf is ready.</h2>
          <p className="mt-3 text-muted-foreground">Add an EPUB to start your collection.</p>
        </section>
      )}
      <p className="mt-auto pt-12 text-sm text-muted-foreground">Books stay on this device. Keep your original files: browser data can be cleared.</p>
    </main>
  );
}
