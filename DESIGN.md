# Tale design plan

## Direction

The reference has a clear direction: **a dark plum bookshelf where book covers provide the color**. This replaces the earlier Mint look. The reference's second screen is an audio player; Tale will adapt its quiet, immersive feel for EPUB reading. Audio remains for later.

Reference: [.agents/ui-inspo.webp](.agents/ui-inspo.webp)

Tale is a personal library for EPUBs the reader imports. The interface should make it easy to find a book, resume it, and settle into reading. It should feel like a collection of actual books, without inventing recommendations, a catalog, or social features.

## Foundations

| Part    | Direction                                                                                                                                                                                                     | Current implementation                                                                                                                                                              |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Color   | Near-black plum ground, slightly lighter violet surfaces, soft lavender text. Book covers carry the strongest color. Use brighter violet and a little coral sparingly for interaction and feedback. No cream. | Shared shadcn tokens in `src/app/globals.css`; dark background is `#181623`. A related light theme remains available.                                                               |
| Type    | Expressive serif for the library heading and book titles; clean sans serif for controls and metadata. Keep book text in its own adjustable reading style.                                                     | Fraunces and Figtree are loaded in `src/app/layout.tsx` and exposed as `font-serif` and `font-sans`. EPUB content keeps its own typography unless the reader explicitly changes it. |
| Shape   | Rounded covers and panels, restrained borders, very soft depth. Covers should feel like the main objects on the shelf.                                                                                        | The shared radius token is `1rem`; use it consistently rather than giving every element a new radius.                                                                               |
| Spacing | Compact mobile controls, generous space around headings and cover groups. The reader is quieter than the library.                                                                                             | Layout work is pending.                                                                                                                                                             |
| Icons   | One consistent, thin-stroke icon set for navigation and actions. Icons support clear labels.                                                                                                                  | Choose from the icon library already installed in the app when adding or replacing icons.                                                                                           |

### Token rules

Use the existing shadcn semantic variables and their Tailwind classes throughout the app. Avoid page-specific hex values for ordinary surfaces and controls.

| Purpose                              | Token / class                                                   |
| ------------------------------------ | --------------------------------------------------------------- |
| App canvas and main text             | `background` / `foreground`, `bg-background`, `text-foreground` |
| Raised content and book panels       | `card` / `card-foreground`, `bg-card`                           |
| Menus and overlays                   | `popover` / `popover-foreground`                                |
| Main action and selected control     | `primary` / `primary-foreground`                                |
| Quiet controls and supporting panels | `secondary`, `muted`, `muted-foreground`                        |
| Hover or selected surface            | `accent` / `accent-foreground`                                  |
| Dividers, inputs, keyboard focus     | `border`, `input`, `ring`                                       |
| Errors and destructive actions       | `destructive`                                                   |

The dark theme is the visual reference; the light theme should keep the same hierarchy, typography, and component behavior. Check text and control contrast in both. The EPUB iframe must receive reader colors from these same tokens so it does not become an unrelated surface.

## Screens

### Library

Lead with **Your library** and a clear **Add EPUB** action. When a book has saved progress, show a **Continue reading** section first. Put the rest of the imported books in a cover-led shelf. The section names describe real local data; do not add the reference's _Recommended_ section without a recommendation feature.

Let actual EPUB covers dominate each item. Keep their aspect ratio, and place title and author beneath. A missing cover gets a restrained typographic fallback. Keep **Read** and **Remove** available without laying controls over cover art. Long titles and author names must wrap without breaking the grid.

### Reader

Use a compact title bar and a comfortable text canvas. Keep chapter selection, text size, theme, and page navigation reachable but secondary to the book. A cover may appear while entering a book; it should not consume reading space after the content opens. The page controls should remain understandable without imitating the audio controls in the reference.

The reader should preserve the current EPUB position when appearance changes. Use a readable line length and enough page padding on wider screens; on phones, give the text priority over persistent chrome.

### Responsive behavior

On phones, use a cover shelf and controls that are easy to reach with a thumb. On desktop, let the shelf become a wider grid with more breathing room. Keep touch targets at least 44px, visible keyboard focus, and no horizontal overflow. Test both a narrow phone viewport and a wide desktop viewport with real book covers and long metadata.

## States to design

- **Empty library:** explain that books come from the user's own EPUB files and make Add EPUB the obvious next step.
- **Missing or slow cover:** show the title without a broken-image frame or layout jump.
- **Importing and failure:** show progress or a clear busy state; errors should explain what happened and how to retry.
- **Saved progress:** identify the book to resume without claiming a page number that EPUB reflow can change.
- **Opening and reading error:** keep a path back to the library.
- **Removing a book:** make the action distinguishable from Read and preserve a clear confirmation of what will be deleted.

## Implementation sequence

Make small, focused commits as required by `AGENTS.md`.

1. **Foundations — done:** define the dark and light shadcn color tokens, set Figtree and Fraunces, and use the dark theme by default.
2. **Shared controls — done:** library and reader buttons, the chapter select, focus styles, panels, and dividers use shared components and semantic tokens. Apply the same treatment when icons are introduced.
3. **Library:** build the cover-led layout and real Continue reading section, including empty and missing-cover states.
4. **Reader:** simplify the toolbar and navigation, align the EPUB canvas with the theme, and check that position survives appearance changes.
5. **Visual review:** compare phone and desktop renders with the reference, then check contrast, overflow, focus, loading, and error states.

The PWA release work remains deferred under `AGENTS.md`. Audio, accounts, sync, annotations, search, and a catalog remain outside this design pass.

## Done when

- Library and reader feel like parts of one system in dark and light modes.
- Covers lead the library; controls remain clear and accessible.
- Continue reading appears only for books with saved progress and opens at the saved passage.
- The reader keeps text comfortable and the controls findable at phone and desktop widths.
- Empty, loading, missing-cover, error, and long-title states are usable.
