// Builds the printable 9 x 13 cm table banner with a QR code to the game.
//
//   npm run banner                                  (uses the default URL below)
//   npm run banner -- --url=https://example.com/memorygame/
//
// Outputs in banner/, for portrait (9x13) and landscape (13x9 and 12.5x9):
//   banner-9x13.pdf / banner-13x9.pdf              exact trim size (home / photo printing)
//   banner-9x13-bleed.pdf / banner-13x9-bleed.pdf  with 3 mm bleed (print shops)
//   banner-9x13.png / banner-13x9.png              trim size at 300 dpi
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
const qrSvg = await QRCode.toString(gameUrl, { type: "svg", errorCorrectionLevel: "Q", margin: 1, color: { dark: "#000000", light: "#ffffff" } });
const VARIANTS = [
  { template: "template.html", html: "banner.html", name: "banner-9x13", width: 90, height: 130 },
  { template: "template-landscape.html", html: "banner-landscape.html", name: "banner-13x9", width: 130, height: 90 },
  { template: "template-landscape.html", html: "banner-landscape-12.5x9.html", name: "banner-12.5x9", width: 125, height: 90 },
];
for (const variant of VARIANTS) {
  const template = await readFile(`${bannerDir}${variant.template}`, "utf8");
  await writeFile(`${bannerDir}${variant.html}`, template.replace("{{QR_SVG}}", qrSvg).replaceAll("{{TRIM_W}}", String(variant.width)).replaceAll("{{TRIM_H}}", String(variant.height)));
}
await writeFile(`${bannerDir}qr.svg`, qrSvg);
const { chromium } = require("playwright");
const browser = await chromium.launch();
const MM_TO_PX = 96 / 25.4;
const BLEED = 3;
async function render({ variant, trim, pdfPath, pngPath }) {
  const widthMm = variant.width + (trim ? 0 : 2 * BLEED);
  const heightMm = variant.height + (trim ? 0 : 2 * BLEED);
  const page = await browser.newPage({
    viewport: { width: Math.round(widthMm * MM_TO_PX), height: Math.round(heightMm * MM_TO_PX) },
    deviceScaleFactor: 300 / 96,
  });
  await page.goto(pathToFileURL(`${bannerDir}${variant.html}`).href, { waitUntil: "networkidle" });
  if (trim) await page.evaluate(() => document.documentElement.classList.add("trim"));
  await page.evaluate(() => document.fonts.ready);
  const fontOk = await page.evaluate(() => document.fonts.check('900 12mm "Noto Sans Georgian"', "მეხსიერება"));
  if (!fontOk) console.warn("Warning: Noto Sans Georgian did not load, the banner will use a fallback font.");
  await page.pdf({ path: pdfPath, width: `${widthMm}mm`, height: `${heightMm}mm`, printBackground: true, pageRanges: "1" });
  if (pngPath) await page.screenshot({ path: pngPath, clip: { x: 0, y: 0, width: widthMm * MM_TO_PX, height: heightMm * MM_TO_PX } });
  await page.close();
}
for (const variant of VARIANTS) {
  await render({ variant, trim: true, pdfPath: `${bannerDir}${variant.name}.pdf`, pngPath: `${bannerDir}${variant.name}.png` });
  await render({ variant, trim: false, pdfPath: `${bannerDir}${variant.name}-bleed.pdf` });
}
await browser.close();
console.log(`Banners built for ${gameUrl}`);
