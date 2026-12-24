import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(__dirname, '..', 'dist');

async function main() {
  for (const rel of ['index.html', 'styles.css', 'sitemap.xml', 'robots.txt', '.nojekyll']) {
    const stat = await fs.stat(path.join(DIST, rel));
    if (!stat.isFile()) throw new Error(`Missing dist/${rel}`);
  }
  const items = (await fs.readdir(path.join(DIST, 'items'))).length;
  const compares = (await fs.readdir(path.join(DIST, 'compare'))).length;
  if (items < 1 || compares < 1) throw new Error('Expected item and comparison pages');
  console.log(`VERIFY OK: ${items} item pages, ${compares} comparison pages.`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
