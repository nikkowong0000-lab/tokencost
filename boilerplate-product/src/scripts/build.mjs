import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

const CSS = `:root{--bg:#fafaf8;--surface:#fff;--ink:#141413;--muted:#52524e;--border:#e3e2dc;--accent:#0f766e}
*{box-sizing:border-box}body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:var(--bg);color:var(--ink);line-height:1.55}
.wrap{max-width:980px;margin:0 auto;padding:24px 20px}header{border-bottom:1px solid var(--border);background:var(--surface)}
a{color:var(--accent);text-decoration:none}a:hover{text-decoration:underline}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px;margin:16px 0}
.card{display:block;padding:14px;background:var(--surface);border:1px solid var(--border);border-radius:8px;color:var(--ink)}
.card:hover{border-color:var(--accent);text-decoration:none}
table{width:100%;border-collapse:collapse;background:var(--surface);border:1px solid var(--border)}
th,td{padding:10px 12px;border-bottom:1px solid var(--border);text-align:left}
.btn{display:inline-block;padding:9px 14px;border-radius:6px;background:var(--accent);color:#fff;font-weight:600}
footer{margin-top:36px;padding-top:16px;border-top:1px solid var(--border);font-size:13px;color:var(--muted)}`;

function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function page(site, basePath, title, desc, canonical, body) {
  const fullUrl = `${site.baseUrl.replace(/\/+$/, '')}${canonical}`;
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${esc(fullUrl)}">
  <link rel="stylesheet" href="${basePath}/styles.css">
</head>
<body>
  <header><div class="wrap"><a href="${basePath}/"><strong>${esc(site.siteName)}</strong></a></div></header>
  <main class="wrap">${body}<footer>${esc(site.siteName)} · <a href="${basePath}/sitemap.xml">Sitemap</a></footer></main>
</body>
</html>\n`;
}

async function write(rel, content) {
  const target = path.join(DIST, rel);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, content, 'utf8');
}

async function main() {
  const site = JSON.parse(await fs.readFile(path.join(ROOT, 'config', 'site.json'), 'utf8'));
  const data = JSON.parse(await fs.readFile(path.join(ROOT, 'data', 'items.json'), 'utf8'));
  const baseUrl = site.baseUrl.replace(/\/+$/, '');
  const basePath = new URL(baseUrl).pathname.replace(/\/+$/, '');
  const items = data.items || [];

  await fs.rm(DIST, { recursive: true, force: true });
  await write('styles.css', CSS);
  await write('.nojekyll', '');

  const pairs = [];
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      pairs.push({ slug: `${items[i].slug}-vs-${items[j].slug}`, a: items[i], b: items[j] });
    }
  }

  const banner = site.productBanner?.enabled
    ? `<section class="card" style="margin:24px 0;border-left:4px solid var(--accent)"><h2>${esc(site.productBanner.name)} (${esc(site.productBanner.price)})</h2><p>${esc(site.productBanner.description)}</p><a class="btn" href="${esc(site.productBanner.url)}" target="_blank" rel="noopener">Get It Now</a></section>`
    : '';

  const homeBody = `<h1>${esc(site.siteName)}</h1>
<p>${esc(site.tagline)}</p>
<p><small>Updated ${esc(data.updatedAt)} · ${items.length} items · ${pairs.length} comparisons</small></p>
<h2>Directory</h2>
<div class="grid">${items.map((x) => `<a class="card" href="${basePath}/items/${x.slug}/"><strong>${esc(x.name)}</strong><br><small>${esc(x.category)} · $${x.priceMonthly}/mo</small></a>`).join('')}</div>
<h2>Head-to-Head Comparisons</h2>
<div class="grid">${pairs.map((p) => `<a class="card" href="${basePath}/compare/${p.slug}/"><strong>${esc(p.a.name)} vs ${esc(p.b.name)}</strong><br><small>$${p.a.priceMonthly} vs $${p.b.priceMonthly}/mo</small></a>`).join('')}</div>
${banner}`;
  await write('index.html', page(site, basePath, site.siteName, site.tagline, '/', homeBody));

  for (const item of items) {
    const body = `<p><a href="${basePath}/">Home</a> / ${esc(item.name)}</p>
<h1>${esc(item.name)}</h1>
<p>${esc(item.summary)}</p>
<table><tr><th>Category</th><td>${esc(item.category)}</td></tr><tr><th>Monthly Price</th><td>$${item.priceMonthly}/mo</td></tr><tr><th>Tier</th><td>${esc(item.tier)}</td></tr></table>
<p><a class="btn" href="${esc(item.url)}" target="_blank" rel="noopener sponsored">Visit ${esc(item.name)}</a></p>${banner}`;
    await write(`items/${item.slug}/index.html`, page(site, basePath, `${item.name} — ${site.siteName}`, item.summary, `/items/${item.slug}/`, body));
  }

  for (const p of pairs) {
    const winner = p.a.priceMonthly <= p.b.priceMonthly ? p.a : p.b;
    const diff = Math.abs(p.a.priceMonthly - p.b.priceMonthly);
    const body = `<p><a href="${basePath}/">Home</a> / ${esc(p.a.name)} vs ${esc(p.b.name)}</p>
<h1>${esc(p.a.name)} vs ${esc(p.b.name)}</h1>
<p><strong>${esc(winner.name)}</strong> saves <strong>$${diff}/mo</strong> compared to the alternative.</p>
<table><tr><th>Metric</th><th>${esc(p.a.name)}</th><th>${esc(p.b.name)}</th></tr>
<tr><td>Category</td><td>${esc(p.a.category)}</td><td>${esc(p.b.category)}</td></tr>
<tr><td>Price / mo</td><td>$${p.a.priceMonthly}</td><td>$${p.b.priceMonthly}</td></tr>
<tr><td>Tier</td><td>${esc(p.a.tier)}</td><td>${esc(p.b.tier)}</td></tr></table>${banner}`;
    await write(`compare/${p.slug}/index.html`, page(site, basePath, `${p.a.name} vs ${p.b.name} — ${site.siteName}`, `Compare ${p.a.name} and ${p.b.name}.`, `/compare/${p.slug}/`, body));
  }

  const urls = ['/', ...items.map((x) => `/items/${x.slug}/`), ...pairs.map((p) => `/compare/${p.slug}/`)];
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${esc(baseUrl + u)}</loc><lastmod>${esc(data.updatedAt)}</lastmod></url>`).join('\n')}\n</urlset>\n`;
  await write('sitemap.xml', sitemap);
  await write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${baseUrl}/sitemap.xml\n`);

  console.log(`Built ${urls.length} pages (${items.length} items, ${pairs.length} comparisons).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
