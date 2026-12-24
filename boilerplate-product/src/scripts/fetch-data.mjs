import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_PATH = path.join(ROOT, 'data', 'items.json');

// Replace with any public JSON API URL (pricing feeds, open data, GitHub releases, etc.)
const FEED_URL = process.env.DATA_FEED_URL || '';

async function main() {
  if (!FEED_URL) {
    console.log('No DATA_FEED_URL set — keeping existing data/items.json snapshot.');
    return;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(FEED_URL, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const payload = await res.json();
    const items = Array.isArray(payload) ? payload : payload.items || [];
    if (!items.length) throw new Error('Feed returned 0 items');

    const normalized = {
      updatedAt: new Date().toISOString().slice(0, 10),
      items,
    };
    await fs.writeFile(DATA_PATH, `${JSON.stringify(normalized, null, 2)}\n`, 'utf8');
    console.log(`Updated data/items.json with ${items.length} items.`);
  } catch (err) {
    console.warn(`Feed fetch failed (${err.message}); keeping existing data/items.json.`);
  } finally {
    clearTimeout(timer);
  }
}

main();
