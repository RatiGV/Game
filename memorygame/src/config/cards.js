/**
 * Card manifest - the single source of truth for the 12 card pairs.
 *
 * To swap artwork: drop new files into `assets/cards/` and update `imageUrl`
 * (paths are relative to index.html). No game logic changes are needed.
 *
 * - `pairId`   unique id per pair ("pair-01" .. "pair-12")
 * - `label`    accessible alt text, also shown as the fallback face when the
 *              image is missing or fails to load
 * - `imageUrl` optional; leave empty ("") to use the text placeholder face
 */
export const CARD_MANIFEST = [
  { pairId: "pair-01", label: "ბარათი 01", imageUrl: "assets/cards/01.png" },
  { pairId: "pair-02", label: "ბარათი 02", imageUrl: "assets/cards/02.png" },
  { pairId: "pair-03", label: "დამოუკიდებლობა", imageUrl: "assets/cards/03.png" },
  { pairId: "pair-04", label: "გაბედვა", imageUrl: "assets/cards/04.png" },
  { pairId: "pair-05", label: "ბარათი 05", imageUrl: "assets/cards/05.png" },
  { pairId: "pair-06", label: "სიყვარული", imageUrl: "assets/cards/06.png" },
  { pairId: "pair-07", label: "ბარათი 07", imageUrl: "assets/cards/07.png" },
  { pairId: "pair-08", label: "ბარათი 08", imageUrl: "assets/cards/08.webp" },
  { pairId: "pair-09", label: "ბარათი 09", imageUrl: "assets/cards/09.png" },
  { pairId: "pair-10", label: "ბარათი 10", imageUrl: "assets/cards/10.png" },
  { pairId: "pair-11", label: "ხედვა", imageUrl: "assets/cards/11.png" },
  { pairId: "pair-12", label: "სიბრძნე", imageUrl: "assets/cards/12.png" },
];

/**
 * Optional card-back image (relative to index.html).
 * Leave empty to use the built-in CSS card back.
 */
export const CARD_BACK_IMAGE_URL = "";
