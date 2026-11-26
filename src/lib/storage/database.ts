type DatabaseConfig = {
  name: string;
  version: number;
  stores: readonly {
    name: string;
    options?: IDBObjectStoreParameters;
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
    open.onupgradeneeded = () => {
      for (const store of stores) {
        if (!open.result.objectStoreNames.contains(store.name))
          open.result.createObjectStore(store.name, store.options);
      }
    };
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
    open.onblocked = () =>
      reject(new Error("Close other Tale tabs and try again."));
  });
}
