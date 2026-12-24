import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const BP_SRC = path.join(ROOT, 'boilerplate-product', 'src');
const OUT_ZIP = path.join(ROOT, 'boilerplate-product', 'zero-cost-pseo-boilerplate.zip');

async function main() {
  // Smoke-test the shipped boilerplate directly before zipping
  await execFileAsync(process.execPath, [path.join(BP_SRC, 'scripts', 'build.mjs')], { cwd: BP_SRC });
  const { stdout } = await execFileAsync(process.execPath, [path.join(BP_SRC, 'scripts', 'verify.mjs')], { cwd: BP_SRC });
  console.log(`Boilerplate smoke test: ${stdout.trim()}`);
  await fs.rm(path.join(BP_SRC, 'dist'), { recursive: true, force: true });

  await fs.rm(OUT_ZIP, { force: true });
  if (process.platform === 'win32') {
    const srcGlob = path.join(BP_SRC, '*');
    await execFileAsync('powershell.exe', [
      '-NoProfile',
      '-Command',
      `Compress-Archive -Path '${srcGlob.replace(/'/g, "''")}' -DestinationPath '${OUT_ZIP.replace(/'/g, "''")}' -Force`,
    ]);
  } else {
    const items = await fs.readdir(BP_SRC);
    await execFileAsync('zip', ['-r', OUT_ZIP, ...items], { cwd: BP_SRC });
  }

  const stat = await fs.stat(OUT_ZIP);
  console.log(`Packaged boilerplate -> ${path.relative(ROOT, OUT_ZIP)} (${stat.size} bytes)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
