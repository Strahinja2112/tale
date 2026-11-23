# Book app

A Vite + React scaffold for a personal EPUB reader PWA.
The scaffold only renders a placeholder; reader features are planned in [PLAN.md](PLAN.md).

## Development

Requires Node.js 22 or newer and npm.

```sh
npm install
npm run dev
```

Build with `npm run build`. Serve the production build with `npm run preview`.

## Stack

Vite + React, plain JavaScript and CSS. The MVP runs entirely in the browser,
so server rendering and a backend are unnecessary. Add dependencies only as
features need them. Audio is a later phase.
