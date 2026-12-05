// Builds the printable 9 x 13 cm table banner with a QR code to the game.
//
//   npm run banner                                  (uses the default URL below)
//   npm run banner -- --url=https://example.com/memorygame/
//
// Outputs in banner/:
//   banner-9x13.pdf        exact trim size 90 x 130 mm (home / photo printing)
//   banner-9x13-bleed.pdf  96 x 136 mm with 3 mm bleed (print shops)
//   banner-9x13.png        90 x 130 mm at 300 dpi
//   banner.html            the rendered source
//
// Needs the `qrcode` dev dependency (npm install) and Playwright with Chromium.
import { readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import QRCode from "qrcode";
const DEFAULT_URL = "https://ratigv.github.io/Game/memorygame/";
const require = createRequire(import.meta.url);
const bannerDir = fileURLToPath(new URL("../banner/", import.meta.url));
const urlArg = process.argv.find((arg) => arg.startsWith("--url="));
const gameUrl = urlArg ? urlArg.slice("--url=".length) : DEFAULT_URL;
try {
  new URL(gameUrl);
} catch {
  console.error(`Not a valid URL: ${gameUrl}`);
  process.exit(1);
}
const escapeHtml = (text) => text.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const qrSvg = await QRCode.toString(gameUrl, { type: "svg", errorCorrectionLevel: "Q", margin: 1, color: { dark: "#000000", light: "#ffffff" } });
const template = await readFile(`${bannerDir}template.html`, "utf8");
const html = template.replace("{{QR_SVG}}", qrSvg).replace("{{URL}}", escapeHtml(gameUrl.replace(/^https?:\/\//, "")));
await writeFile(`${bannerDir}banner.html`, html);
await writeFile(`${bannerDir}qr.svg`, qrSvg);
const { chromium } = require("playwright");
const browser = await chromium.launch();
const pageUrl = pathToFileURL(`${bannerDir}banner.html`).href;
const MM_TO_PX = 96 / 25.4;
async function render({ trim, pdfPath, pngPath }) {
  const widthMm = trim ? 90 : 96;
  const heightMm = trim ? 130 : 136;
  const page = await browser.newPage({
    viewport: { width: Math.round(widthMm * MM_TO_PX), height: Math.round(heightMm * MM_TO_PX) },
    deviceScaleFactor: 300 / 96,
  });
  await page.goto(pageUrl, { waitUntil: "networkidle" });
  if (trim) await page.evaluate(() => document.documentElement.classList.add("trim"));
  await page.evaluate(() => document.fonts.ready);
  const fontOk = await page.evaluate(() => document.fonts.check('900 12mm "Noto Sans Georgian"', "მეხსიერება"));
  if (!fontOk) console.warn("Warning: Noto Sans Georgian did not load, the banner will use a fallback font.");
  await page.pdf({ path: pdfPath, width: `${widthMm}mm`, height: `${heightMm}mm`, printBackground: true, pageRanges: "1" });
  if (pngPath) await page.screenshot({ path: pngPath, clip: { x: 0, y: 0, width: widthMm * MM_TO_PX, height: heightMm * MM_TO_PX } });
  await page.close();
}
await render({ trim: true, pdfPath: `${bannerDir}banner-9x13.pdf`, pngPath: `${bannerDir}banner-9x13.png` });
await render({ trim: false, pdfPath: `${bannerDir}banner-9x13-bleed.pdf` });
await browser.close();
console.log(`Banner built for ${gameUrl}`);
