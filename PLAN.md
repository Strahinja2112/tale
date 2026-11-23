# EPUB MVP implementation plan

## Scope

Import DRM-free EPUB files, keep a local library, read comfortably, resume at
the saved location, and reopen offline. No accounts, sync, audio, annotations,
or storefront in this phase.

## Ordered small commits

1. **Scaffold Vite + React.** Keep one placeholder screen and development/build scripts.
2. **Library shell.** Add responsive library and empty states, accessible import control,
   and navigation between library and reader. No fake books or inactive buttons.
3. **Local book storage.** Add IndexedDB persistence for file blobs and metadata.
   Store reading progress separately so page turns do not rewrite whole books.
   Handle blocked/unavailable storage and quota errors without losing existing books.
4. **EPUB import.** Choose and integrate an EPUB renderer after checking maintenance,
   licensing, mobile support, and untrusted-content isolation. Extract title,
   author and cover; validate files and report unsupported/DRM-protected books.
   Prevent duplicate imports and clean up temporary URLs on failure.
5. **Library actions.** Open and remove books, with deletion confirmation.
   Verify books survive reload and deleting one leaves other books intact.
6. **Reader.** Render content with scripts disabled, chapter navigation, and
   previous/next controls. Handle loading and rendering failures with a way back.
   Check images, long chapters, and narrow screens using representative EPUBs.
7. **Resume.** Persist the renderer's stable location marker per book, restore it
   on reopen, and handle invalid markers. Check switching books and closing quickly.
8. **Preferences.** Add text sizing and light/dark themes; save preferences locally.
   Preserve the current reading location when appearance or viewport changes.
9. **PWA.** Add manifest, installation icons and versioned service-worker caching
   for the app shell. Keep book files in IndexedDB. Provide safe update behavior.
10. **Acceptance checks.** Verify import → read → close → reopen offline → resume
    on desktop and actual iPhone/Android devices. Cover invalid files, storage failures,
    deletion, keyboard navigation, focus visibility and app upgrades.

Each implementation commit includes its focused checks. Avoid introducing routing,
global state libraries, backend services or a UI framework before they are needed.

## Done when

A reader can install the app, import several EPUBs, read and change chapters,
customize text, close the app, and reliably resume offline. Errors are visible
and recoverable. Books never leave the device through an app upload.

## Limits to communicate

Browser storage can be cleared or evicted: users must retain original EPUBs.
DRM and fixed-layout EPUB support depend on the renderer and must be documented
once evaluated. Audio will be planned after the ebook workflow is usable.
