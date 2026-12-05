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

## Table banner (9 x 13 cm)

Printable banner with a QR code to the game, in `banner/`:

- `banner-9x13.pdf` - exact 90 x 130 mm, for home or photo printing (print at 100% / "actual size")
- `banner-9x13-bleed.pdf` - 96 x 136 mm with 3 mm bleed, for print shops
- `banner-9x13.png` - 90 x 130 mm at 300 dpi

The banner shows no link text, only the QR code.

The QR points to `https://ratigv.github.io/Game/memorygame/` (GitHub Pages). To point it somewhere else, rebuild:

```bash
npm install
npm run banner -- --url=https://your-domain.ge/memorygame/
```

Edit `banner/template.html` to change the design. The build needs Playwright with Chromium.

## Notes

- All interface text is in Georgian. Strings live in `index.html` and the views under `src/ui/`; time is shown in seconds as `წმ`.
- The separator (`•••`) follows the reference `buildLeaderboardView` logic: it only appears when there is a gap between #10 and the window. At rank #13 the window is #11-#15, which already follows #10, so no separator is shown. From rank #14 on, it is.
- Timing is drift-free: remaining time is computed from `performance.now()` on every animation frame, and a click after time has run out counts as a loss even if the frame has not fired yet.
