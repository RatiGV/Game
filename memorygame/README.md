# Memory Match - მეხსიერება

A Georgian-language 24-card (12 pairs) memory game with a 60-second countdown, a right-to-left shrinking timer bar, completion-time tracking and a Top 10 + contextual-rank leaderboard.

Plain HTML, CSS and ES modules. No build step and no runtime dependencies.

## Run

```bash
npm start
```

Open http://localhost:5173. Any static server works too, as long as `index.html` is served over http (ES modules do not load from `file://`).

## Test

```bash
npm test
```

Uses the built-in Node test runner (Node 18+). Covers `buildLeaderboardView` (ranks #1, #10, #11, #12, #13, #14+, second-to-last, last, timeout), sorting and tie-breaks, storage, dev seed, deck creation, name validation and the game state machine with a fake clock (mismatch lock, rapid clicks, a win at 59.9s, timeout).

## Project layout

```
memorygame/
├── index.html              Screens: start, game, result
├── css/styles.css          Styling, 3D flip, responsive grid (6x4 desktop, 4x6 at <=1024px)
├── assets/cards/           Card face images (and optional card back)
├── src/
│   ├── config/cards.js     Card manifest: the single source of truth for the 12 pairs
│   ├── config/app.js       Dev seed toggle and storage key
│   ├── game/               DOM-free logic: controller (state machine), deck, shuffle, name rules
│   ├── services/           Leaderboard service, localStorage adapter, dev seed
│   ├── ui/                 Start, game (board + timer bar), result and leaderboard views
│   ├── utils/format.js     Time formatting
│   └── main.js             Wires controller, services and views together
├── tests/                  Unit tests
└── scripts/serve.js        Zero-dependency dev server
```

## Changing the cards

Edit `src/config/cards.js` only. Each entry needs a unique `pairId`, a `label` (alt text and fallback) and an optional `imageUrl` relative to `index.html`. If an image is missing or fails to load, the card shows its number and label instead. A warning is logged when the manifest is not exactly 12 unique pairs. Set `CARD_BACK_IMAGE_URL` to use an image for the card back; leave it empty for the built-in design.

## Leaderboard

- Stored in `localStorage` under `memorygame.leaderboard.v1`. Each finished run is its own entry (by id), so players can beat their own record. Timeouts are not stored.
- Sorted by `completionTimeMs` ascending, then `createdAt` ascending.
- To use a backend, write an adapter with `getAll()`, `add(entry)`, `remove(ids)` and `clear()` (all async) and pass it to `initLeaderboard({ adapter })` in `src/services/index.js`. UI code does not change.

### Dev seed

18 mock entries for testing the rank window:

- `?seed=1` adds them, `?seed=0` removes them (real runs are kept)
- `?resetLeaderboard=1` wipes the leaderboard
- or set `devSeed: true` in `src/config/app.js`

## Hosting on smartacademy.ge

The repository is deployed with cPanel Git Version Control into `public_html/games/`, so the game is served at https://smartacademy.ge/games/memorygame/. If it returns 404, check that `games/` and its subfolders are readable by the web server (folders `755`, files `644`), the same as other static folders such as `photobooth/`:

```bash
chmod 755 games && find games/memorygame -type d -exec chmod 755 {} + && find games/memorygame -type f -exec chmod 644 {} +
```

## Table banners (9 x 13 cm portrait, 13 x 9 cm and 12.5 x 9 cm landscape)

Printable banners with a QR code to the game, in `banner/`:

- `banner-9x13.pdf` / `banner-13x9.pdf` / `banner-12.5x9.pdf` - exact trim size, for home or photo printing (print at 100% / "actual size")
- `banner-9x13-bleed.pdf` / `banner-13x9-bleed.pdf` / `banner-12.5x9-bleed.pdf` - with 3 mm bleed, for print shops
- `banner-9x13.png` / `banner-13x9.png` / `banner-12.5x9.png` - trim size at 300 dpi

The banners show no link text, only the QR code. Designs: `banner/template.html` (portrait) and `banner/template-landscape.html` (landscape, both sizes).

The QR points to `https://smartacademy.ge/games/memorygame/`. To point it somewhere else, rebuild:

```bash
npm install
npm run banner -- --url=https://your-domain.ge/memorygame/
```

The build needs Playwright with Chromium.

## Notes

- All interface text is in Georgian. Strings live in `index.html` and the views under `src/ui/`; time is shown in seconds as `წმ`.
- The separator (`•••`) follows the reference `buildLeaderboardView` logic: it only appears when there is a gap between #10 and the window. At rank #13 the window is #11-#15, which already follows #10, so no separator is shown. From rank #14 on, it is.
- Timing is drift-free: remaining time is computed from `performance.now()` on every animation frame, and a click after time has run out counts as a loss even if the frame has not fired yet.
