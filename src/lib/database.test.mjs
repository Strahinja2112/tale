import assert from "node:assert/strict";
import { test } from "node:test";
import { database } from "./database.ts";

test("opens existing book stores and creates settings store", async () => {
	const original = globalThis.indexedDB;
	const created = [];
	const opened = [];
	globalThis.indexedDB = {
		open(name, version) {
			opened.push([name, version]);
			const existing = new Set(name === "tale-books" ? ["books", "progress"] : []);
			const request = {
				result: {
					objectStoreNames: { contains: (store) => existing.has(store) },
					createObjectStore(store, options) {
						created.push([name, store, options]);
						existing.add(store);
					},
				},
			};
			queueMicrotask(() => {
				request.onupgradeneeded();
				request.onsuccess();
			});
			return request;
		},
	};
	try {
		await database({
			name: "tale-books",
			version: 2,
			stores: [{ name: "books", options: { keyPath: "id" } }, { name: "progress" }],
		});
		await database({ name: "tale-settings", version: 1, stores: [{ name: "preferences" }] });
		assert.deepEqual(opened, [["tale-books", 2], ["tale-settings", 1]]);
		assert.deepEqual(created, [["tale-settings", "preferences", undefined]]);
	} finally {
		globalThis.indexedDB = original;
	}
});
