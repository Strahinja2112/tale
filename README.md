# Tale

A personal EPUB reader PWA built with Next.js. The app is at the scaffold stage; the [MVP plan](PLAN.md) covers the reader, local library, saved progress, and offline use.

## Development

```sh
pnpm install
pnpm dev
```

Open http://localhost:3000. Run `pnpm build` for a production build.

The planned MVP stores imported EPUBs and reading progress on each device. Keep the original files because browser storage can be cleared.
