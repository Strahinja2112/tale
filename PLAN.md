# EPUB MVP plan

## Current status

The Next.js app now has a local EPUB library, epub.js reader, chapter and page
navigation, saved CFI progress, text size and theme controls, a manifest, icons,
and service-worker caching. The production build passes with `next build --webpack`.
The app has not yet been exercised in a browser or on a phone in this session.
The sample EPUB was moved out of `public/` into ignored `.local/epub/`, but an
earlier Git commit still contains it.

## Product decision

The first release is a personal reader for DRM-free EPUBs. Books and progress
stay in the browser on each device. Vercel serves the app; it does not receive
book files. Audio, accounts, sync, annotations, search, and a catalog come later.

Use epub.js for the first reader implementation, after checking it against a
few real EPUBs on mobile. Run it only in a client component. Save the imported
file in IndexedDB and save its EPUB CFI progress in a separate record, so page
turns do not rewrite the file. Use the existing UI components where they help.

## Remaining work

1. Test the complete import → read → close → reopen → resume workflow with the
   local sample and at least one other DRM-free EPUB. Fix any EPUB compatibility
   or layout issues found.
2. Test PWA installation and offline reopening on desktop, iPhone, and Android.
   Verify that the book and reader assets load after a fresh app restart.
3. Review invalid import, duplicate import, storage quota, deletion, keyboard
   focus, and narrow-screen controls. Fix any failures before release.
4. If publishing the GitHub repository, remove the sample EPUB from repository
   history if redistribution rights are absent. Its deletion from the current
   tree does not erase earlier commits.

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

## Features to add later on in dev cycle

- Reader will not always finish on the end of the page so it would be good to add higlighting a specific word that the reader read last so he/she can know exactly where to pick it up at
