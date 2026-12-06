// Copies the brand kit from /brand (the only committed copy) into /public so
// the site serves it: the whole kit under /brand/, plus the favicons and the
// touch icon at the site root where browsers look for them.
// Runs automatically before `npm run dev` and `npm run build`.
import { copyFile, mkdir, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const brandDir = fileURLToPath(new URL('../brand/', import.meta.url));
const publicDir = fileURLToPath(new URL('../public/', import.meta.url));
const rootFiles = ['favicon.svg', 'favicon.ico', 'apple-touch-icon.png'];

const kit = (await readdir(brandDir)).filter((f) => /\.(svg|png|ico)$/.test(f));
for (const f of rootFiles) {
  if (!kit.includes(f)) throw new Error(`brand/${f} is missing — run \`npm run brand\`.`);
}

await mkdir(`${publicDir}brand/`, { recursive: true });
await Promise.all([
  ...kit.map((f) => copyFile(brandDir + f, `${publicDir}brand/${f}`)),
  ...rootFiles.map((f) => copyFile(brandDir + f, publicDir + f)),
]);
console.log(`Brand kit copied to public/: ${kit.length} files in brand/, ${rootFiles.length} at the root.`);
