# Tale

A personal EPUB reader PWA built with Next.js. Import DRM-free EPUBs, read them offline, and resume where you left off. Books and progress stay in browser storage on each device.

## Development

```sh
pnpm install
pnpm dev
```

Install the pre-commit hook once per clone with `pnpm hooks:install`.

Open http://localhost:3000. Build with `pnpm build`. The reader is client-side; no account or server database is required.

## Use

Add an EPUB from your device, choose **Read**, and navigate with the page buttons or chapter menu. Text size and reading theme are saved locally. Remove deletes a book and its progress from this device.

Install the PWA from a supported browser after deploying over HTTPS. Open the app and a book while online before relying on offline use, so the reader assets can be cached.

Keep your original EPUBs. Clearing browser data can erase books and progress. Books are not uploaded by Tale.

See [PLAN.md](PLAN.md) for the remaining acceptance checks and later scope.
