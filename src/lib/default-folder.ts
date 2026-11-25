const DB_NAME = "tale-settings";
const STORE = "preferences";
const KEY = "default-folder";

function database(): Promise<IDBDatabase> {
	return new Promise((resolve, reject) => {
		const open = indexedDB.open(DB_NAME, 1);
		open.onupgradeneeded = () => open.result.createObjectStore(STORE);
		open.onsuccess = () => resolve(open.result);
		open.onerror = () => reject(open.error);
	});
}

export async function getDefaultFolder(): Promise<FileSystemDirectoryHandle | null> {
	const db = await database();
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
	const db = await database();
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
