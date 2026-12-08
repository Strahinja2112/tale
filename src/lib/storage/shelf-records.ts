export function backfillShelf<Media>(
  shelf: IDBObjectStore,
  mediaStore: string,
  summarize: (media: Media) => object,
) {
  const read = shelf.transaction.objectStore(mediaStore).openCursor();
  read.onsuccess = () => {
    const cursor = read.result;
    if (!cursor) return;
    shelf.add(summarize(cursor.value as Media));
    cursor.continue();
  };
}
