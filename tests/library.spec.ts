import { expect, test } from "@playwright/test";
import { resolve } from "node:path";

const epub = resolve("tests/fixtures/Two Chapters.epub");
const audiobook = resolve("tests/fixtures/Silent Audiobook.mp3");

test("imports an EPUB and resumes at the selected chapter after reload", async ({
  page,
}) => {
  await page.goto("/read");
  await page.getByLabel("Choose ebook file").first().setInputFiles(epub);
  await page.getByRole("button", { name: "Read Two Chapters" }).click();
  await expect(
    page.getByRole("region", { name: "Reading Two Chapters" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Chapters", exact: true }).click();
  await page.getByRole("button", { name: /^Second Chapter/ }).click();
  const chapter = page
    .frameLocator("iframe")
    .getByRole("heading", { name: "Second Chapter" });
  await expect(chapter).toBeVisible();
  await page.getByRole("button", { name: "Back to library" }).click();
  await expect(
    page.getByRole("button", { name: "Continue Two Chapters" }),
  ).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Continue Two Chapters" }).click();
  await expect(chapter).toBeVisible();
});

test("keeps one audio session while browsing and restores position after reload", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByLabel("Choose audiobook file")
    .first()
    .setInputFiles(audiobook);
  await page
    .getByRole("button", { name: "Listen to Silent Audiobook" })
    .click();
  const player = page.getByRole("region", {
    name: "Listening to Silent Audiobook",
  });
  await player.getByRole("button", { name: "Play", exact: true }).click();
  await player.getByRole("button", { name: "Forward 15 seconds" }).click();

  const audio = page.locator("audio");
  await expect
    .poll(() =>
      audio.evaluate((element) => (element as HTMLAudioElement).currentTime),
    )
    .toBeGreaterThan(14);
  await audio.evaluate((element) => {
    element.dataset.testSession = "original";
  });
  await page.goBack();
  const miniPlayer = page.getByRole("region", { name: "Mini player" });
  await expect(
    miniPlayer.getByRole("button", { name: "Pause audiobook" }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Read", exact: true })
    .filter({ visible: true })
    .click();
  await expect(
    miniPlayer.getByRole("button", { name: "Pause audiobook" }),
  ).toBeVisible();
  await expect(audio).toHaveAttribute("data-test-session", "original");
  await miniPlayer.getByRole("button", { name: "Pause audiobook" }).click();
  await page
    .getByRole("link", { name: "Listen", exact: true })
    .filter({ visible: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Continue Silent Audiobook" }),
  ).toBeVisible();
  await page.reload();
  await expect(miniPlayer).toBeVisible();
  await expect(
    miniPlayer.getByRole("button", { name: "Play audiobook" }),
  ).toBeVisible();
  await expect
    .poll(() =>
      audio.evaluate((element) => (element as HTMLAudioElement).currentTime),
    )
    .toBeGreaterThan(14);
});

test("upgrades an existing library without losing files or progress", async ({
  page,
}) => {
  await page.goto("/favicon.ico");
  await page.evaluate(async () => {
    for (const { name, version, store, progress } of [
      {
        name: "tale-books",
        version: 2,
        store: "books",
        progress: { cfi: "epubcfi(/6/2)", percentage: 25 },
      },
      {
        name: "tale-audiobooks",
        version: 1,
        store: "audiobooks",
        progress: { seconds: 18, duration: 40, lastListenedAt: 1 },
      },
    ]) {
      await new Promise<void>((resolve, reject) => {
        const open = indexedDB.open(name, version);
        open.onupgradeneeded = () => {
          const db = open.result;
          db.createObjectStore(store, { keyPath: "id" }).put({
            id: "existing",
            title: store === "books" ? "Legacy ebook" : "Legacy audiobook",
            file: new File(["original media"], "original"),
            addedAt: 1,
            cover: null,
          });
          db.createObjectStore("progress").put(progress, "existing");
        };
        open.onsuccess = () => {
          open.result.close();
          resolve();
        };
        open.onerror = () => reject(open.error);
      });
    }
  });

  await page.goto("/read");
  await expect(
    page.getByRole("button", { name: "Continue Legacy ebook" }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Listen", exact: true })
    .filter({ visible: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Continue Legacy audiobook" }),
  ).toBeVisible();

  const stored = await page.evaluate(async () => {
    async function read(name: string, store: string) {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const open = indexedDB.open(name);
        open.onsuccess = () => resolve(open.result);
        open.onerror = () => reject(open.error);
      });
      try {
        return await new Promise<{ file?: File; title: string }>(
          (resolve, reject) => {
            const get = db
              .transaction(store)
              .objectStore(store)
              .get("existing");
            get.onsuccess = () => resolve(get.result);
            get.onerror = () => reject(get.error);
          },
        );
      } finally {
        db.close();
      }
    }
    return Promise.all([
      read("tale-books", "books").then((book) => book.file?.text()),
      read("tale-audiobooks", "audiobooks").then((book) => book.file?.text()),
      read("tale-books", "shelf").then((book) => "file" in book),
      read("tale-audiobooks", "shelf").then((book) => "file" in book),
    ]);
  });
  expect(stored).toEqual(["original media", "original media", false, false]);
});
