import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(ROOT, 'toolkit-product', 'src');
const OUT_ZIP = path.join(ROOT, 'toolkit-product', 'tokencost-budget-guard.zip');

async function main() {
  await fs.rm(OUT_ZIP, { force: true });
  const files = await fs.readdir(SRC_DIR);
  if (files.length === 0) {
    throw new Error('toolkit-product/src is empty');
  }

  if (process.platform === 'win32') {
    const srcGlob = path.join(SRC_DIR, '*');
    await execFileAsync('powershell.exe', [
      '-NoProfile',
      '-Command',
      `Compress-Archive -Path '${srcGlob.replace(/'/g, "''")}' -DestinationPath '${OUT_ZIP.replace(/'/g, "''")}' -Force`,
    ]);
  } else {
    await execFileAsync('zip', ['-r', OUT_ZIP, ...files], { cwd: SRC_DIR });
  }

  const stat = await fs.stat(OUT_ZIP);
  console.log(`Packaged ${files.length} files into ${path.relative(ROOT, OUT_ZIP)} (${stat.size} bytes)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
