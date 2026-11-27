# Tale

A personal EPUB/PDF reader and audiobook player built with Next.js. Import your EPUBs, PDFs, or single-file MP3/M4B audiobooks. Files stay in browser storage on each device.

## Development

```sh
pnpm install
pnpm dev
```

Install the pre-commit hook once per clone with `pnpm hooks:install`.

Open http://localhost:3000. Build with `pnpm build`. The reader is client-side; no account or server database is required.

## Use

Choose **Add book** to open one file picker for EPUB, PDF, MP3, or M4B. Tale opens EPUBs and PDFs in Read and audio files in Listen. EPUB reading position and audiobook playback position are saved locally. PDF viewing uses your browser's PDF viewer. Remove deletes a book and its progress from this device.

Install the PWA from a supported browser after deploying over HTTPS. Open the app and a book while online before relying on offline use, so the reader assets can be cached.

Keep your original EPUBs. Clearing browser data can erase books and progress. Books are not uploaded by Tale.

See [PLAN.md](PLAN.md) for the remaining acceptance checks and later scope.
