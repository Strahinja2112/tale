# Tale completion plan

## Before release

1. **Reader reliability:** Check first open, reopen, chapter navigation, font size, theme, and saved position with several EPUBs on phone and desktop. Add focused regression checks for failures found.
2. **Book interaction:** Let readers select and copy text, follow internal links and footnotes, and use page controls without blocking the EPUB content. Check pointer, touch, and keyboard use.
3. **Data safety:** Add an export and restore path for books and reading progress. Browser storage alone can be cleared; keep original EPUBs until restore has been checked.

## Finish or remove

4. **Placeholders:** Implement reader search if it belongs in the first release. Hide unfinished Search, Listen, and Stats controls until their actions work.
5. **Release checks and docs:** Verify keyboard and screen reader access, import and error flows, and update the README with the supported release scope and manual checks.

PWA work is deferred until the end of development.
