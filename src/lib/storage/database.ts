type DatabaseConfig = {
  name: string;
  version: number;
  stores: readonly {
    name: string;
    options?: IDBObjectStoreParameters;
    onCreate?: (store: IDBObjectStore) => void;
  }[];
};

export function database({
  name,
  version,
  stores,
}: DatabaseConfig): Promise<IDBDatabase> {
  if (!globalThis.indexedDB) {
    return Promise.reject(
      new Error("Local storage is unavailable in this browser."),
    );
  }

  return new Promise((resolve, reject) => {
    const open = indexedDB.open(name, version);
    let blocked = false;
    open.onupgradeneeded = () => {
      for (const store of stores) {
        if (!open.result.objectStoreNames.contains(store.name)) {
          const created = open.result.createObjectStore(
            store.name,
            store.options,
          );
          store.onCreate?.(created);
        }
      }
    };
    open.onsuccess = () => {
      const db = open.result;
      db.onversionchange = () => db.close();
      if (blocked) db.close();
      else resolve(db);
    };
    open.onerror = () => reject(open.error);
    open.onblocked = () => {
      blocked = true;
      reject(new Error("Close other Tale tabs and try again."));
    };
  });
}
