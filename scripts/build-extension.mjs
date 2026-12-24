import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const EXT_SRC = path.join(ROOT, 'chrome-extension', 'src');
const ICONS_DIR = path.join(EXT_SRC, 'icons');
const OUT_ZIP = path.join(ROOT, 'chrome-extension', 'tokencost-chrome-extension.zip');

// Pure-Node PNG generator (CRC32 + IHDR/IDAT/IEND) for crisp solid-teal "$" icons
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

const GLYPH_DOLLAR = [
  '00100',
  '01111',
  '10100',
  '01110',
  '00101',
  '11110',
  '00100',
];

function createIconPng(size) {
  const rowSize = 1 + size * 4;
  const raw = Buffer.alloc(rowSize * size);

  const bgR = 15, bgG = 118, bgB = 110; // #0f766e
  const fgR = 250, fgG = 250, fgB = 248; // #fafaf8

  const glyphH = GLYPH_DOLLAR.length;
  const glyphW = GLYPH_DOLLAR[0].length;
  const pad = Math.max(2, Math.floor(size * 0.2));
  const availW = size - pad * 2;
  const availH = size - pad * 2;

  for (let y = 0; y < size; y++) {
    const rowOff = y * rowSize;
    raw[rowOff] = 0; // filter none
    for (let x = 0; x < size; x++) {
      let isFg = false;
      if (x >= pad && x < size - pad && y >= pad && y < size - pad) {
        const gx = Math.floor(((x - pad) / availW) * glyphW);
        const gy = Math.floor(((y - pad) / availH) * glyphH);
        if (GLYPH_DOLLAR[gy]?.[gx] === '1') isFg = true;
      }
      const p = rowOff + 1 + x * 4;
      raw[p] = isFg ? fgR : bgR;
      raw[p + 1] = isFg ? fgG : bgG;
      raw[p + 2] = isFg ? fgB : bgB;
      raw[p + 3] = 255;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw)),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

async function main() {
  await fs.mkdir(ICONS_DIR, { recursive: true });
  for (const size of [16, 48, 128]) {
    await fs.writeFile(path.join(ICONS_DIR, `icon${size}.png`), createIconPng(size));
  }

  // Sync top 6 clean models from data/models.json
  const data = JSON.parse(await fs.readFile(path.join(ROOT, 'data', 'models.json'), 'utf8'));
  const wanted = ['openai', 'anthropic', 'google', 'deepseek', 'x-ai', 'qwen'];
  const noisy = /(:free|:batch|:exacto|:extended|:tee|-tee$|-batch$|guard|embed|moderation|audio|image|vision-exp)/i;
  const picked = [];
  for (const provider of wanted) {
    const found = data.models.find((m) => m.provider === provider && m.blendedPer1M > 0 && !noisy.test(m.id));
    if (found) {
      picked.push({
        id: found.id,
        displayName: found.displayName,
        providerName: found.providerName,
        inputPer1M: found.inputPer1M,
        outputPer1M: found.outputPer1M,
      });
    }
  }
  await fs.writeFile(
    path.join(EXT_SRC, 'rates.json'),
    `${JSON.stringify({ updatedAt: data.updatedAt, models: picked }, null, 2)}\n`,
    'utf8'
  );

  await fs.rm(OUT_ZIP, { force: true });
  if (process.platform === 'win32') {
    const srcGlob = path.join(EXT_SRC, '*');
    await execFileAsync('powershell.exe', [
      '-NoProfile',
      '-Command',
      `Compress-Archive -Path '${srcGlob.replace(/'/g, "''")}' -DestinationPath '${OUT_ZIP.replace(/'/g, "''")}' -Force`,
    ]);
  } else {
    const items = await fs.readdir(EXT_SRC);
    await execFileAsync('zip', ['-r', OUT_ZIP, ...items], { cwd: EXT_SRC });
  }

  const stat = await fs.stat(OUT_ZIP);
  console.log(`Packaged Chrome extension (${picked.length} rates, 3 PNG icons) -> ${path.relative(ROOT, OUT_ZIP)} (${stat.size} bytes)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
