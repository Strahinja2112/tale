import { database } from "./database";
import { openFile, requestFileAccess, type LinkedFile } from "./linked-file";
import { backfillShelf } from "./shelf-records";

export type AudiobookTrack<Source = File> = {
  file: Source;
  path: string;
  duration: number;
};

export type AudiobookSummary = {
  id: string;
  title: string;
  author?: string;
  cover?: Blob | null;
  addedAt: number;
};

type Audiobook<Source> = AudiobookSummary & {
  file: Source;
  tracks?: [AudiobookTrack<Source>, ...AudiobookTrack<Source>[]];
};

export type StoredAudiobook = Audiobook<File>;
type AudiobookRecord = Audiobook<File | LinkedFile> & {
  directory?: FileSystemDirectoryHandle;
};

type ShelfRecord = AudiobookSummary & { sourceKey: string };

function summarize({
  id,
  title,
  author,
  cover,
  addedAt,
  file,
  tracks,
}: AudiobookRecord): ShelfRecord {
  return {
    id,
    title,
    author,
    cover,
    addedAt,
    sourceKey: JSON.stringify(
      tracks
        ? tracks.map(({ path, file }) => [path, file.size])
        : [file.name, file.size],
    ),
  };
}

const BOOKS = "audiobooks";
const PROGRESS = "progress";
const SHELF = "shelf";
const AUDIO_DATABASE = {
  name: "tale-audiobooks",
  version: 2,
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

export async function listAudiobooks(): Promise<AudiobookSummary[]> {
  const db = await database(AUDIO_DATABASE);
  try {
    const books = await request<AudiobookSummary[]>(
      db.transaction(SHELF).objectStore(SHELF).getAll(),
    );
    return books.sort((a, b) => b.addedAt - a.addedAt);
  } finally {
    db.close();
  }
}

export async function getAudiobook(
  id: string,
  requestAccess = false,
): Promise<StoredAudiobook | undefined> {
  const db = await database(AUDIO_DATABASE);
  try {
    const book = await request<AudiobookRecord | undefined>(
      db.transaction(BOOKS).objectStore(BOOKS).get(id),
    );
    if (!book) return;
    if (!book.tracks) {
      return {
        ...book,
        file: await openFile(book.file, requestAccess),
        tracks: undefined,
      };
    }
    if (requestAccess && book.directory)
      await requestFileAccess(book.directory);
    const [first, ...remaining] = book.tracks;
    const openTrack = async (track: AudiobookTrack<File | LinkedFile>) => ({
      ...track,
      file: await openFile(track.file, requestAccess && !book.directory),
    });
    const firstTrack = await openTrack(first);
    const tracks = await Promise.all(remaining.map(openTrack));
    return { ...book, file: firstTrack.file, tracks: [firstTrack, ...tracks] };
  } finally {
    db.close();
  }
}

export async function saveAudiobookCover(
  id: string,
  cover: Blob | null,
): Promise<void> {
  await updateAudiobookDetails(id, { cover });
}

export async function fillAudiobookDetails(
  id: string,
  { author, cover }: Pick<AudiobookSummary, "author" | "cover">,
): Promise<void> {
  await updateAudiobookDetails(id, { author, cover }, true);
}

async function updateAudiobookDetails(
  id: string,
  details: Pick<AudiobookSummary, "author" | "cover">,
  fillMissing = false,
): Promise<void> {
  const db = await database(AUDIO_DATABASE);
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction([BOOKS, SHELF], "readwrite");
      const store = transaction.objectStore(BOOKS);
      const lookup = store.get(id);
      lookup.onsuccess = () => {
        if (!lookup.result) return;
        const book = lookup.result as AudiobookRecord;
        const updated: AudiobookRecord = {
          ...book,
          author: book.author || details.author,
          cover: fillMissing ? (book.cover ?? details.cover) : details.cover,
        };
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

export async function addAudiobook(
  source:
    LinkedFile | [AudiobookTrack<LinkedFile>, ...AudiobookTrack<LinkedFile>[]],
  metadata?: { title?: string; author?: string; cover?: Blob | null },
  directory?: FileSystemDirectoryHandle,
): Promise<string> {
  const tracks = Array.isArray(source) ? source : undefined;
  const file = Array.isArray(source) ? source[0].file : source;
  if (
    (tracks?.map((track) => track.file) ?? [file]).some(
      (part) => !/\.(mp3|m4a|m4b)$/i.test(part.name) || !part.size,
    )
  )
    throw new Error("Choose a nonempty MP3, M4A, or M4B file.");
  if (
    tracks?.some(({ duration }) => !Number.isFinite(duration) || duration <= 0)
  )
    throw new Error("Could not determine the length of every audiobook track.");

  const book: AudiobookRecord = {
    id: crypto.randomUUID(),
    title:
      metadata?.title ||
      file.name.replace(/\.(mp3|m4a|m4b)$/i, "").trim() ||
      "Untitled audiobook",
    author: metadata?.author,
    cover: metadata?.cover ?? null,
    file,
    tracks,
    directory,
    addedAt: Date.now(),
  };
  const db = await database(AUDIO_DATABASE);
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction([BOOKS, SHELF], "readwrite");
      const shelf = transaction.objectStore(SHELF);
      const summary = summarize(book);
      const lookup = shelf.index("sourceKey").getKey(summary.sourceKey);
      lookup.onsuccess = () => {
        if (lookup.result !== undefined) {
          reject(new Error("This audiobook is already in your library."));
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
