import { database } from "@/lib/storage/database";

export type StoredAudiobook = {
  id: string;
  title: string;
  author?: string;
  cover?: Blob | null;
  file: File;
  addedAt: number;
};

const BOOKS = "audiobooks";
const PROGRESS = "progress";
const AUDIO_DATABASE = {
  name: "tale-audiobooks",
  version: 1,
  stores: [{ name: BOOKS, options: { keyPath: "id" } }, { name: PROGRESS }],
};

type AudioProgress = {
  seconds: number;
  duration: number;
  lastListenedAt: number;
};

function request<T>(operation: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    operation.onsuccess = () => resolve(operation.result);
    operation.onerror = () => reject(operation.error);
  });
}

export async function listAudiobooks(): Promise<StoredAudiobook[]> {
  const db = await database(AUDIO_DATABASE);
  try {
    const books = await request<StoredAudiobook[]>(
      db.transaction(BOOKS).objectStore(BOOKS).getAll(),
    );
    return books.sort((a, b) => b.addedAt - a.addedAt);
  } finally {
    db.close();
  }
}

export async function getAudiobook(
  id: string,
): Promise<StoredAudiobook | undefined> {
  const db = await database(AUDIO_DATABASE);
  try {
    return await request<StoredAudiobook | undefined>(
      db.transaction(BOOKS).objectStore(BOOKS).get(id),
    );
  } finally {
    db.close();
  }
}

export async function saveAudiobookCover(
  id: string,
  cover: Blob | null,
): Promise<void> {
  const db = await database(AUDIO_DATABASE);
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

export async function addAudiobook(
  file: File,
  metadata?: { title?: string; author?: string; cover?: Blob | null },
): Promise<string> {
  if (!/\.(mp3|m4b)$/i.test(file.name) || !file.size)
    throw new Error("Choose a nonempty MP3 or M4B file.");

  const db = await database(AUDIO_DATABASE);
  try {
    const existing = await request<StoredAudiobook[]>(
      db.transaction(BOOKS).objectStore(BOOKS).getAll(),
    );
    if (
      existing.some(
        (book) => book.file.name === file.name && book.file.size === file.size,
      )
    )
      throw new Error("This audiobook is already in your library.");

    const book: StoredAudiobook = {
      id: crypto.randomUUID(),
      title:
        metadata?.title ||
        file.name.replace(/\.(mp3|m4b)$/i, "").trim() ||
        "Untitled audiobook",
      author: metadata?.author,
      cover: metadata?.cover ?? null,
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

export async function getAudioProgress(id: string): Promise<number> {
  const db = await database(AUDIO_DATABASE);
  try {
    const saved = await request<number | AudioProgress | undefined>(
      db.transaction(PROGRESS).objectStore(PROGRESS).get(id),
    );
    return typeof saved === "number" ? saved : (saved?.seconds ?? 0);
  } finally {
    db.close();
  }
}

export async function listAudioProgress(): Promise<
  Map<IDBValidKey, AudioProgress>
> {
  const db = await database(AUDIO_DATABASE);
  try {
    const store = db.transaction(PROGRESS).objectStore(PROGRESS);
    const [keys, values] = await Promise.all([
      request<IDBValidKey[]>(store.getAllKeys()),
      request<(number | AudioProgress)[]>(store.getAll()),
    ]);
    return new Map(
      keys.map((key, index) => {
        const saved = values[index];
        return [
          key,
          typeof saved === "number"
            ? { seconds: saved, duration: 0, lastListenedAt: 0 }
            : saved,
        ];
      }),
    );
  } finally {
    db.close();
  }
}

export async function saveAudioProgress(
  id: string,
  seconds: number,
  duration: number,
): Promise<void> {
  if (!Number.isFinite(seconds) || seconds < 0) return;
  const db = await database(AUDIO_DATABASE);
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(PROGRESS, "readwrite");
      transaction.objectStore(PROGRESS).put(
        {
          seconds,
          duration,
          lastListenedAt: Date.now(),
        } satisfies AudioProgress,
        id,
      );
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

export async function removeAudiobook(id: string): Promise<void> {
  const db = await database(AUDIO_DATABASE);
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

export async function deleteAudioProgress(id: string): Promise<void> {
  const db = await database(AUDIO_DATABASE);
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
