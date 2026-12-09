# Tale

Tale is a browser app for reading your own ebooks and listening to audiobooks. Import a file from your device and pick up where you left off in the same browser. Tale needs no account and keeps your shelf and progress in browser storage. New imports link to files on your device.

## Get started

1. On **Listen**, select **Add** and choose **File** for a single MP3, M4A, or M4B. Choose **Folder** for an audiobook split across tracks.
2. On **Read**, select **Add** to choose an EPUB or PDF.
3. Select the book on the shelf to start reading or listening.

| File format                                 | Shelf      | What to expect                                                                                       |
| ------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------- |
| EPUB (`.epub`)                              | **Read**   | Tale’s ebook reader saves your reading position.                                                     |
| PDF (`.pdf`)                                | **Read**   | Your browser’s built-in PDF viewer handles the document. Tale saves reading position for EPUBs only. |
| MP3 (`.mp3`), M4A (`.m4a`), or M4B (`.m4b`) | **Listen** | Import a single file or a folder of tracks. Tale saves your playback position.                       |

## Read an ebook

In an EPUB, click or tap the left or right side of the page to turn it. Use the center of the page to show or hide the reading controls.

- Use the progress slider to jump to a different part of the book.
- Open **Chapters** to find and jump to a chapter when the book includes a table of contents.
- Use the reader controls to change the text size or switch between light and dark pages.
- Return to **Continue reading** on the **Read** shelf to resume.

## Listen to an audiobook

Open a title on the **Listen** shelf and press **Play**. Use the playback slider to seek or the skip buttons to move back or forward by 15 seconds. You can change playback speed or set the **Night timer** to pause after a set number of minutes.

To import an audiobook split across files, choose **Add → Folder** on the Listen shelf, then select the folder for that title. Tale uses the folder name as the title and orders tracks by path, so `Chapter 2.mp3` plays before `Chapter 10.mp3`. Playback advances through the tracks automatically.

Open **Chapters** to jump to a track in a folder import or to an embedded chapter in a single-file audiobook. Return to **Continue listening** to resume from your saved position.

Tap the down chevron or swipe down from the top of the player to keep listening while you browse. The mini-player appears on both shelves. Tap its cover or title to expand it again.

## Manage your library

- Use the search field on either shelf to find a title or author.
- Press and hold a book tile to open its options. You can add or change its cover image, remove saved progress to start over, or remove the imported book and its progress.
- Open **Settings** to choose the **Light**, **Dark**, **Olive**, or **Midnight** appearance.
- If your browser supports folder selection, use **Settings → Default book folder** to choose where **Add book** opens. New imports require a browser that supports linking local files. Folder imports also require directory picker support.

## Keep your books and progress

Tale stores file links and progress in the browser profile you use to open the app. Older imports still use their saved copies. Use the same browser profile and app address to find your library again. Other browsers and devices have their own libraries.

Keep linked files in place and connect their drive or SD card before opening them. If the browser asks for access again, use **Retry file access**. Clearing site data removes your shelf and progress.

## Run Tale locally

From a checkout of this repository, use Node.js 20.9 or later and pnpm. To serve the production version locally, run the following commands, then open <http://localhost:3000>.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

For development, run `pnpm dev` and open the same address. To enable the repository’s pre-commit hook, run `pnpm hooks:install` once per clone.

To run the browser regression tests, run `pnpm exec playwright install chromium` once, then `pnpm test:e2e`. If a Tale development server is already running, set `TALE_TEST_BASE_URL=http://localhost:3000` to use it.
