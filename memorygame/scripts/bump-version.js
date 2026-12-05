// Stamps a version query (?v=...) on every relative ES module import in src/
// and on the CSS / entry script in index.html, so browsers that cached an
// older build download the new files.
//
//   npm run bump            (version = current UTC time, e.g. 20261205-2010)
//   npm run bump -- 42      (custom version)
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("..", import.meta.url));
const version = process.argv[2] || new Date().toISOString().replace(/[-:]/g, "").replace("T", "-").slice(0, 13);
if (!/^[\w.-]+$/.test(version)) {
  console.error(`Invalid version: ${version}`);
  process.exit(1);
}
const stamp = (spec) => `${spec.replace(/\?v=[^"']*$/, "")}?v=${version}`;
async function listJs(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await listJs(full)));
    else if (entry.name.endsWith(".js")) out.push(full);
  }
  return out;
}
let changed = 0;
for (const file of await listJs(join(root, "src"))) {
  const source = await readFile(file, "utf8");
  const next = source.replace(/(\bfrom\s+|\bimport\s*\(\s*|\bimport\s+)(["'])(\.{1,2}\/[^"']+?\.js(?:\?v=[^"']*)?)\2/g, (match, lead, quote, spec) => `${lead}${quote}${stamp(spec)}${quote}`);
  if (next !== source) {
    await writeFile(file, next);
    changed += 1;
  }
}
const indexPath = join(root, "index.html");
const html = await readFile(indexPath, "utf8");
const nextHtml = html
  .replace(/(href=")(css\/styles\.css(?:\?v=[^"]*)?)(")/, (m, a, spec, b) => `${a}${stamp(spec)}${b}`)
  .replace(/(src=")(src\/main\.js(?:\?v=[^"]*)?)(")/, (m, a, spec, b) => `${a}${stamp(spec)}${b}`);
if (nextHtml !== html) {
  await writeFile(indexPath, nextHtml);
  changed += 1;
}
console.log(`Version ${version} stamped in ${changed} files.`);
