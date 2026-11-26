import { database } from "@/lib/storage/database";

const STORE = "preferences";
const KEY = "default-folder";
const SETTINGS_DATABASE = {
  name: "tale-settings",
  version: 1,
  stores: [
    {
      name: STORE,
    },
  ],
};

export async function getDefaultFolder(): Promise<FileSystemDirectoryHandle | null> {
  const db = await database(SETTINGS_DATABASE);
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction(STORE).objectStore(STORE).get(KEY);
      request.onsuccess = () => resolve(request.result ?? null);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

export async function setDefaultFolder(
  folder: FileSystemDirectoryHandle | null,
): Promise<void> {
  const db = await database(SETTINGS_DATABASE);
  try {
    await new Promise<void>((resolve, reject) => {
      const request = db.transaction(STORE, "readwrite").objectStore(STORE);
      const operation = folder ? request.put(folder, KEY) : request.delete(KEY);
      operation.onsuccess = () => resolve();
      operation.onerror = () => reject(operation.error);
    });
  } finally {
    db.close();
  }
}
