import { database } from "./database";
import { openFile, type LinkedFile } from "./linked-file";
import { backfillShelf } from "./shelf-records";

export type BookSummary = {
  id: string;
  title: string;
  author?: string;
  cover?: Blob | null;
  format?: "epub" | "pdf";
  addedAt: number;
};

export type StoredBook = BookSummary & {
  file: File;
};

type BookRecord = BookSummary & { file: File | LinkedFile };

type ShelfRecord = BookSummary & { sourceKey: string };

function summarize({
  id,
  title,
  author,
  cover,
  format,
  addedAt,
  file,
}: BookRecord): ShelfRecord {
  return {
    id,
    title,
    author,
    cover,
    format,
    addedAt,
    sourceKey: JSON.stringify([file.name, file.size]),
  };
}

const BOOKS = "books";
const PROGRESS = "progress";
const SHELF = "shelf";
const BOOK_DATABASE = {
  name: "tale-books",
  version: 3,
  stores: [
    { name: BOOKS, options: { keyPath: "id" } },
    { name: PROGRESS },
    {
      name: SHELF,
      options: { keyPath: "id" },
      onCreate: (store: IDBObjectStore) => {
        store.createIndex("sourceKey", "sourceKey", { unique: false });
        backfillShelf(store, BOOKS, summarize);
      },
    },
  ],
};

type ReadingProgress = {
  cfi: string;
  percentage?: number;
  lastReadAt?: number;
};

function request<T>(operation: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    operation.onsuccess = () => resolve(operation.result);
    operation.onerror = () => reject(operation.error);
  });
}

export async function listBooks(): Promise<BookSummary[]> {
  const db = await database(BOOK_DATABASE);
  try {
    const books = await request<BookSummary[]>(
      db.transaction(SHELF).objectStore(SHELF).getAll(),
    );
    return books.sort((a, b) => b.addedAt - a.addedAt);
  } finally {
    db.close();
  }
}

export async function getBook(
  id: string,
  requestAccess = false,
): Promise<StoredBook | undefined> {
  const db = await database(BOOK_DATABASE);
  try {
    const book = await request<BookRecord | undefined>(
      db.transaction(BOOKS).objectStore(BOOKS).get(id),
    );
    if (book)
      return { ...book, file: await openFile(book.file, requestAccess) };
  } finally {
    db.close();
  }
}

export async function addBook(
  file: LinkedFile,
  title: string,
  author?: string,
  cover?: Blob | null,
  format: "epub" | "pdf" = "epub",
): Promise<string> {
  const db = await database(BOOK_DATABASE);
  try {
    const book: BookRecord = {
      id: crypto.randomUUID(),
      title,
      author,
      cover: cover ?? null,
      format,
      file,
      addedAt: Date.now(),
    };
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction([BOOKS, SHELF], "readwrite");
      const shelf = transaction.objectStore(SHELF);
      const summary = summarize(book);
      const lookup = shelf.index("sourceKey").getKey(summary.sourceKey);
      lookup.onsuccess = () => {
        if (lookup.result !== undefined) {
          reject(new Error("This book is already in your library."));
          return;
        }
        transaction.objectStore(BOOKS).add(book);
        shelf.add(summary);
      };
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
    return book.id;
  } finally {
    db.close();
  }
}

export async function saveCover(id: string, cover: Blob | null): Promise<void> {
  const db = await database(BOOK_DATABASE);
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction([BOOKS, SHELF], "readwrite");
      const store = transaction.objectStore(BOOKS);
      const lookup = store.get(id);
      lookup.onsuccess = () => {
        if (!lookup.result) return;
        const updated: BookRecord = { ...lookup.result, cover };
        store.put(updated);
        transaction.objectStore(SHELF).put(summarize(updated));
      };
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

export async function getProgress(id: string): Promise<string | undefined> {
  const db = await database(BOOK_DATABASE);
  try {
    const saved = await request<string | ReadingProgress | undefined>(
      db.transaction(PROGRESS).objectStore(PROGRESS).get(id),
    );
    return typeof saved === "string" ? saved : saved?.cfi;
  } finally {
    db.close();
  }
}

export async function listProgress(): Promise<
  Map<IDBValidKey, { percentage?: number; lastReadAt?: number }>
> {
  const db = await database(BOOK_DATABASE);
  try {
    const store = db.transaction(PROGRESS).objectStore(PROGRESS);
    const [keys, values] = await Promise.all([
      request<IDBValidKey[]>(store.getAllKeys()),
      request<(string | ReadingProgress)[]>(store.getAll()),
    ]);
    return new Map(
      keys.map((key, index) => {
        const saved = values[index];
        return [
          key,
          typeof saved === "string"
            ? {}
            : { percentage: saved?.percentage, lastReadAt: saved?.lastReadAt },
        ];
      }),
    );
  } finally {
    db.close();
  }
}

export async function saveProgress(
  id: string,
  cfi: string,
  percentage?: number,
): Promise<void> {
  const db = await database(BOOK_DATABASE);
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(PROGRESS, "readwrite");
      const store = transaction.objectStore(PROGRESS);
      const lookup = store.get(id);
      lookup.onsuccess = () => {
        const saved = lookup.result as string | ReadingProgress | undefined;
        store.put(
          {
            cfi,
            percentage:
              percentage ??
              (typeof saved === "string" ? undefined : saved?.percentage),
            lastReadAt: Date.now(),
          },
          id,
        );
      };
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

export async function removeBook(id: string): Promise<void> {
  const db = await database(BOOK_DATABASE);
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction([BOOKS, PROGRESS, SHELF], "readwrite");
      transaction.objectStore(BOOKS).delete(id);
      transaction.objectStore(SHELF).delete(id);
      transaction.objectStore(PROGRESS).delete(id);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

export async function deleteProgress(id: string): Promise<void> {
  const db = await database(BOOK_DATABASE);

  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(PROGRESS, "readwrite");
      transaction.objectStore(PROGRESS).delete(id);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}
