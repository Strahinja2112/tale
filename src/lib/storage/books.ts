import { database } from "@/lib/storage/database";

export type StoredBook = {
  id: string;
  title: string;
  author?: string;
  cover?: Blob | null;
  format?: "epub" | "pdf";
  file: File;
  addedAt: number;
};

const BOOKS = "books";
const PROGRESS = "progress";
const BOOK_DATABASE = {
  name: "tale-books",
  version: 2,
  stores: [
    {
      name: BOOKS,
      options: {
        keyPath: "id",
      },
    },
    {
      name: PROGRESS,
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

export async function listBooks(): Promise<StoredBook[]> {
  const db = await database(BOOK_DATABASE);
  try {
    const books = await request<StoredBook[]>(
      db.transaction(BOOKS).objectStore(BOOKS).getAll(),
    );
    return books.sort((a, b) => b.addedAt - a.addedAt);
  } finally {
    db.close();
  }
}

export async function getBook(id: string): Promise<StoredBook | undefined> {
  const db = await database(BOOK_DATABASE);
  try {
    return await request<StoredBook | undefined>(
      db.transaction(BOOKS).objectStore(BOOKS).get(id),
    );
  } finally {
    db.close();
  }
}

export async function addBook(
  file: File,
  title: string,
  author?: string,
  cover?: Blob | null,
  format: "epub" | "pdf" = "epub",
): Promise<string> {
  const db = await database(BOOK_DATABASE);
  try {
    const existing = await request<StoredBook[]>(
      db.transaction(BOOKS).objectStore(BOOKS).getAll(),
    );
    if (
      existing.some(
        (book) => book.file.name === file.name && book.file.size === file.size,
      )
    ) {
      throw new Error("This book is already in your library.");
    }
    const book: StoredBook = {
      id: crypto.randomUUID(),
      title,
      author,
      cover: cover ?? null,
      format,
      file,
      addedAt: Date.now(),
    };
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(BOOKS, "readwrite");
      transaction.objectStore(BOOKS).add(book);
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
      const transaction = db.transaction(BOOKS, "readwrite");
      const store = transaction.objectStore(BOOKS);
      const lookup = store.get(id);
      lookup.onsuccess = () => {
        if (lookup.result) store.put({ ...lookup.result, cover });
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
      const transaction = db.transaction([BOOKS, PROGRESS], "readwrite");
      transaction.objectStore(BOOKS).delete(id);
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
