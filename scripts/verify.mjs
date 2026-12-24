import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

function assert(cond, msg) {
  if (!cond) throw new Error(`VERIFY FAIL: ${msg}`);
}

async function listHtmlFiles(dir) {
  const out = [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...(await listHtmlFiles(full)));
    } else if (entry.name.endsWith('.html')) {
      out.push(full);
    }
  }
  return out;
}

async function main() {
  const config = JSON.parse(await fs.readFile(path.join(ROOT, 'config', 'monetization.json'), 'utf8'));
  const basePath = new URL(config.baseUrl).pathname.replace(/\/+$/, '');

  // 1. Validate data/models.json
  const modelsData = JSON.parse(await fs.readFile(path.join(ROOT, 'data', 'models.json'), 'utf8'));
  assert(Array.isArray(modelsData.models), 'data/models.json missing models array');
  assert(modelsData.models.length >= 100, `expected >= 100 models, got ${modelsData.models.length}`);
  for (const m of modelsData.models) {
    assert(Number.isFinite(m.inputPer1M) && m.inputPer1M >= 0, `invalid inputPer1M for ${m.id}`);
    assert(Number.isFinite(m.outputPer1M) && m.outputPer1M >= 0, `invalid outputPer1M for ${m.id}`);
    assert(typeof m.slug === 'string' && m.slug.length > 0, `invalid slug for ${m.id}`);
  }

  // 2. Validate required dist artifacts
  const required = [
    'index.html',
    'toolkit/index.html',
    'api-budget-calculator/index.html',
    'assets/spend.js',
    'sitemap.xml',
    'trimmer/index.html',
    'robots.txt',
    '.nojekyll',
    'assets/styles.css',
    'assets/app.js',
    'data/models.json',
  ];
  for (const rel of required) {
    const stat = await fs.stat(path.join(DIST, rel));
    assert(stat.isFile(), `missing dist/${rel}`);
    if (rel !== '.nojekyll') {
      assert(stat.size > 0, `empty dist/${rel}`);
    }
  }

  // 3. Validate page counts
  const modelDirs = (await fs.readdir(path.join(DIST, 'models'), { withFileTypes: true })).filter((d) => d.isDirectory());
  const compareDirs = (await fs.readdir(path.join(DIST, 'compare'), { withFileTypes: true })).filter((d) => d.isDirectory());
  assert(modelDirs.length >= 40, `expected >= 40 model pages, got ${modelDirs.length}`);
  assert(compareDirs.length >= 80, `expected >= 80 comparison pages, got ${compareDirs.length}`);

  // 4. Inspect HTML files for bad values and basePath asset links
  const htmlFiles = await listHtmlFiles(DIST);
  const badPatterns = [
    { re: />\s*undefined\s*</, label: 'literal undefined text' },
    { re: />\s*NaN\s*</, label: 'literal NaN text' },
    { re: /href="null"/, label: 'href="null"' },
    { re: /href="undefined"/, label: 'href="undefined"' },
  ];

  for (const file of htmlFiles) {
    const html = await fs.readFile(file, 'utf8');
    const rel = path.relative(DIST, file);
    for (const pat of badPatterns) {
      assert(!pat.re.test(html), `${rel} contains ${pat.label}`);
    }
    if (basePath) {
      assert(
        html.includes(`href="${basePath}/assets/styles.css`),
        `${rel} missing basePath stylesheet link (${basePath}/assets/styles.css)`
      );
    }
  }

  // 4b. Syntax-check client JS and verify interactive UI hooks
  await execFileAsync(process.execPath, ['--check', path.join(ROOT, 'src', 'app.js')]);
  const homeHtml = await fs.readFile(path.join(DIST, 'index.html'), 'utf8');
  const homeHooks = [
    'id="lang-toggle"',
    'id="currency-select"',
    'id="model-quick-picks"',
    'id="btn-trim-prompt"',
    'id="chart-scale-toggle"',
    'id="token-volume-summary"',
    'id="nav-toggle"',
    'id="mobile-sticky-bar"',
    'id="router-saved-label"',
    'id="capacity-warning"',
    'id="cache-info"',
    'id="btn-breakdown"',
    'id="breakdown-panel"',
    'id="btn-toggle-advanced"',
    'id="advanced-controls"',
    'id="contextual-guard-cta"',
    'id="btn-show-more-models"',
  ];
  for (const hook of homeHooks) {
    assert(homeHtml.includes(hook), `dist/index.html missing ${hook}`);
  }
  const spendHtml = await fs.readFile(path.join(DIST, 'api-budget-calculator/index.html'), 'utf8');
  assert(spendHtml.includes(config.toolkit.checkoutUrl + '?utm_source=tokencost'), 'Budget checkout missing');
  const js = await fs.readFile(path.join(DIST, 'assets/spend.js'), 'utf8');
  const calculate = new Function(js + '\nreturn reviewSpend')();
  const sample = spendHtml.match(/<textarea id="usage"[^>]*>([^<]+)<\/textarea>/)[1];
  const example = calculate(sample, '2024-02-15', 100, 5);
  assert(example.month === 68.35 && example.pace === 2.26 && example.status === 'Warning', 'Budget example failed');
  assert(calculate(sample, '2024-02-15', 100, 4).status === 'Critical', 'Daily limit failed');
  const toolkitHtml = await fs.readFile(path.join(DIST, 'toolkit', 'index.html'), 'utf8');
  assert(toolkitHtml.includes('id="budget-sim"'), 'dist/toolkit/index.html missing id="budget-sim"');

  // 5. Dry-run toolkit budget guard script
  const { stdout } = await execFileAsync(process.execPath, [
    path.join(ROOT, 'toolkit-product', 'src', 'budget-guard.mjs'),
    '--dry-run',
  ]);
  assert(stdout.includes('[AI API Budget Guard]'), 'budget-guard.mjs dry-run output unexpected');

  console.log(
    `VERIFY OK: ${modelsData.models.length} models, ${modelDirs.length} model pages, ${compareDirs.length} compare pages, ${htmlFiles.length} HTML files, budget-guard dry-run passed.`
  );
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
