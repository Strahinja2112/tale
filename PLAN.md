# EPUB MVP plan

## Starting point

The repo already has Next.js 16, TypeScript, Tailwind, shadcn components, and a
Git history. `app/page.tsx` is still the starter screen. There is no library,
EPUB reader, local book storage, or PWA setup yet. Preserve the existing theme
provider and the uncommitted `app/layout.tsx` work.

## Product decision

The first release is a personal reader for DRM-free EPUBs. Books and progress
stay in the browser on each device. Vercel serves the app; it does not receive
book files. Audio, accounts, sync, annotations, search, and a catalog come later.

Use epub.js for the first reader implementation, after checking it against a
few real EPUBs on mobile. Run it only in a client component. Save the imported
file in IndexedDB and save its EPUB CFI progress in a separate record, so page
turns do not rewrite the file. Use the existing UI components where they help.

## Small commits, in order

1. **App identity and library shell.** Replace the starter page and metadata.
   Show a responsive empty library, an Add EPUB control, and a useful storage
   warning. No decorative controls without behavior.
2. **Local persistence.** Add a small IndexedDB layer for book files, metadata,
   and per-book progress. Handle unavailable storage and quota errors. Keep
   file reads and writes in the browser.
3. **Import and library actions.** Validate `.epub` files, extract title and
   author with epub.js, store the file, list imported books, and allow confirmed
   deletion. Reject invalid or unsupported EPUBs without changing other books.
4. **Reader.** Add a reader route and client-only epub.js rendering. Include
   next/previous page, table of contents, loading and error states, and a clear
   way back to the library. Keep book scripts disabled.
5. **Resume and preferences.** Save the CFI after navigation and when leaving;
   restore it on reopen, falling back to the beginning if invalid. Add text
   size and light/dark reading themes, preserving location through changes.
6. **Install and offline use.** Add a web manifest, icons, and a service worker
   that caches the app shell and reader assets. Keep EPUBs in IndexedDB. Check
   update behavior so a new deployment does not strand an installed reader.
7. **Acceptance pass.** Check the full workflow on desktop and real iPhone and
   Android devices. Fix only issues found in the MVP workflow.

Each commit should be reviewable on its own and include a focused check for any
nontrivial logic. Run the project build after each functional slice. Do not add
a backend, auth, or a global state library for this phase.

## Release check

- Import several DRM-free EPUBs; titles and authors appear after reload.
- Read and navigate chapters on narrow and wide screens.
- Close and reopen a book at the saved passage, including while offline.
- Change text size and theme without losing position.
- Remove one book without affecting others.
- Invalid books and storage failures show a recoverable error.
- Install the PWA and reopen an imported book with the network disabled.
- Keyboard controls, focus visibility, and touch targets remain usable.

Browser storage can be cleared or evicted. Tell users to retain their original
EPUBs; cross-device sync and backup are outside this MVP.
