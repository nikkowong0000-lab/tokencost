import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

const TOP_PROVIDERS = ['openai', 'anthropic', 'google', 'deepseek', 'x-ai', 'meta-llama', 'mistralai', 'qwen'];
const MAX_MODEL_PAGES = 60;
const COMPARE_SEED_COUNT = 16; // 16 * 15 / 2 = 120 comparison pages

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtRate(v) {
  if (!Number.isFinite(v)) return '$0.00';
  if (v === 0) return 'Free';
  if (v < 0.01) return `$${v.toFixed(4)}`;
  if (v < 1) return `$${v.toFixed(3)}`;
  return `$${v.toFixed(2)}`;
}

function fmtUsd(v) {
  if (!Number.isFinite(v) || v === 0) return '$0.00';
  if (v < 0.01) return `$${v.toFixed(4)}`;
  if (v < 1) return `$${v.toFixed(3)}`;
  return `$${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtCtx(tokens) {
  if (!tokens) return '—';
  if (tokens >= 1_000_000) return `${(tokens / 1_000_000).toFixed(tokens % 1_000_000 === 0 ? 0 : 1)}M`;
  return `${Math.round(tokens / 1000)}K`;
}

function monthlyCost(model, inTok, outTok, monthlyReqs) {
  return ((inTok / 1e6) * model.inputPer1M + (outTok / 1e6) * model.outputPer1M) * monthlyReqs;
}

function pickTopModels(models, limit) {
  const paidMajor = models.filter((m) => TOP_PROVIDERS.includes(m.provider) && m.blendedPer1M > 0);
  const picked = [];
  const used = new Set();

  // Round-robin across major providers so pages cover all popular labs evenly
  for (let round = 0; round < 12 && picked.length < limit; round++) {
    for (const p of TOP_PROVIDERS) {
      const candidates = paidMajor.filter((m) => m.provider === p && !used.has(m.id));
      if (!candidates.length) continue;
      // Pick newest non-beta/non-batch style id when possible
      const clean = candidates.find((m) => !/(:free|:batch|:exacto|:extended)/i.test(m.id)) || candidates[0];
      picked.push(clean);
      used.add(clean.id);
      if (picked.length >= limit) break;
    }
  }

  for (const m of models) {
    if (picked.length >= limit) break;
    if (!used.has(m.id)) {
      picked.push(m);
      used.add(m.id);
    }
  }

  return picked;
}

function renderHeader(config, basePath) {
  return `<header class="site-header">
  <div class="container header-inner">
    <a class="brand" href="${basePath}/">
      <span class="brand-mark" aria-hidden="true">$</span>
      <span>${esc(config.siteName)}</span>
    </a>
    <nav class="nav-links" aria-label="Primary">
      <a href="${basePath}/#calculator">Calculator</a>
      <a href="${basePath}/#models">Pricing Table</a>
      <a href="${basePath}/#comparisons">Comparisons</a>
      <a href="${basePath}/toolkit/">Budget Kit</a>
    </nav>
  </div>
</header>`;
}

function renderFooter(config, basePath, updatedAt, totalModels) {
  return `<footer class="site-footer">
  <div class="container footer-inner">
    <div>
      <strong>${esc(config.siteName)}</strong> · Live rates for ${totalModels} AI models · Updated ${esc(updatedAt)}
    </div>
    <div class="footer-links">
      <a href="${basePath}/">Home</a>
      <a href="${basePath}/toolkit/">${esc(config.toolkit.name)}</a>
      <a href="${basePath}/sitemap.xml">Sitemap</a>
      <a href="${esc(config.repoUrl)}" rel="noopener">GitHub</a>
    </div>
  </div>
</footer>`;
}

function renderAdSlot(config) {
  if (!config.ads?.enabled || !config.ads?.clientId) return '';
  return `<section class="section">
  <div class="container">
    <div class="ad-slot">
      <ins class="adsbygoogle"
           style="display:block"
           data-ad-client="${esc(config.ads.clientId)}"
           data-ad-slot="${esc(config.ads.slotId || '')}"
           data-ad-format="auto"
           data-full-width-responsive="true"></ins>
    </div>
  </div>
</section>`;
}

function renderAffiliates(config) {
  const active = (config.affiliates || []).filter((a) => a.enabled);
  if (!active.length) return '';
  return `<section class="section" id="stack">
  <div class="container">
    <div class="section-head">
      <h2>Recommended AI Infrastructure</h2>
      <p>Developer platforms to route, host, or monitor your LLM stack</p>
    </div>
    <div class="promo-grid">
      ${active
        .map(
          (a) => `<article class="promo-card">
        <div>
          <span class="tier-tag">${esc(a.badge)}</span>
          <h3>${esc(a.name)}</h3>
          <p>${esc(a.tagline)}</p>
        </div>
        <div>
          <a class="btn btn-sm" href="${esc(a.url)}" target="_blank" rel="noopener sponsored">${esc(a.cta)}</a>
        </div>
      </article>`
        )
        .join('\n')}
    </div>
  </div>
</section>`;
}

function renderToolkitBanner(config, basePath) {
  if (!config.toolkit?.enabled) return '';
  return `<section class="section">
  <div class="container">
    <div class="toolkit-banner">
      <div>
        <h2>${esc(config.toolkit.name)} (${esc(config.toolkit.price)})</h2>
        <p>${esc(config.toolkit.subtitle)}</p>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;">
        <a class="btn btn-primary" href="${basePath}/toolkit/">See What's Included</a>
      </div>
    </div>
  </div>
</section>`;
}

function wrapPage({ config, basePath, title, description, canonicalPath, jsonLd, bodyHtml, defaultModelId = '' }) {
  const canonicalUrl = `${config.baseUrl.replace(/\/+$/, '')}${canonicalPath}`;
  const ldScript = jsonLd
    ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`
    : '';
  const adScript =
    config.ads?.enabled && config.ads?.clientId
      ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(config.ads.clientId)}" crossorigin="anonymous"></script>`
      : '';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${esc(canonicalUrl)}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${esc(canonicalUrl)}">
  <meta name="twitter:card" content="summary">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <link rel="stylesheet" href="${basePath}/assets/styles.css">
  ${ldScript}
  ${adScript}
</head>
<body>
  ${renderHeader(config, basePath)}
  <main>
    ${bodyHtml}
  </main>
  ${bodyHtml.includes('site-footer') ? '' : renderFooter(config, basePath, config._updatedAt, config._totalModels)}
  <script>window.__TOKENCOST__ = ${JSON.stringify({ basePath, defaultModelId })};</script>
  <script src="${basePath}/assets/app.js" defer></script>
</body>
</html>
`;
}

function buildHomeHtml(config, basePath, data, featuredModels, comparisons) {
  const defaultModel = featuredModels[0] || data.models[0];
  const initialRows = data.models.slice(0, 25);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: config.siteName,
    url: `${config.baseUrl.replace(/\/+$/, '')}/`,
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Any',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description: config.tagline,
  };

  const bodyHtml = `
<section class="hero">
  <div class="container">
    <h1>AI API Cost Calculator</h1>
    <p class="hero-sub">Estimate monthly spend across ${data.totalModels} LLMs and spot cheaper drop-in alternatives using daily updated pricing.</p>
    <p class="meta-line">Last synced ${esc(data.updatedAt)} from OpenRouter public catalog · ${data.providers.length} providers</p>
  </div>
</section>

<section class="section" id="calculator" style="padding-top:10px;">
  <div class="container">
    <div class="calc-grid">
      <div class="panel">
        <div class="two-col field">
          <div>
            <label for="calc-provider">Provider</label>
            <select id="calc-provider">
              <option value="">All providers</option>
            </select>
          </div>
          <div>
            <label for="calc-model">Model</label>
            <select id="calc-model">
              <option value="${esc(defaultModel.id)}">${esc(defaultModel.providerName)}: ${esc(defaultModel.displayName)}</option>
            </select>
          </div>
        </div>

        <div class="field">
          <div class="field-row">
            <label for="calc-input-tokens">Input tokens / request</label>
            <span class="hint tabular">Prompt + context</span>
          </div>
          <div class="two-col" style="grid-template-columns:120px 1fr;align-items:center;">
            <input id="calc-input-tokens" type="number" min="0" step="100" value="1500">
            <input id="calc-input-range" type="range" min="100" max="50000" step="100" value="1500" aria-label="Input tokens slider">
          </div>
        </div>

        <div class="field">
          <div class="field-row">
            <label for="calc-output-tokens">Output tokens / request</label>
            <span class="hint tabular">Generated completion</span>
          </div>
          <div class="two-col" style="grid-template-columns:120px 1fr;align-items:center;">
            <input id="calc-output-tokens" type="number" min="0" step="50" value="500">
            <input id="calc-output-range" type="range" min="50" max="16000" step="50" value="500" aria-label="Output tokens slider">
          </div>
        </div>

        <div class="field">
          <div class="field-row">
            <label for="calc-daily-reqs">Daily requests</label>
            <span class="hint tabular">30-day month</span>
          </div>
          <div class="two-col" style="grid-template-columns:120px 1fr;align-items:center;">
            <input id="calc-daily-reqs" type="number" min="0" step="50" value="1000">
            <input id="calc-daily-range" type="range" min="10" max="50000" step="10" value="1000" aria-label="Daily requests slider">
          </div>
        </div>

        <div class="field">
          <label class="toggle-line">
            <input id="calc-cache-toggle" type="checkbox">
            <span>Assume 70% prompt cache hits (when model supports cache-read pricing)</span>
          </label>
        </div>

        <div class="field">
          <div class="field-row">
            <label for="calc-sample-prompt">Optional: paste sample prompt</label>
            <span id="prompt-token-estimate" class="hint">Paste text to auto-fill input tokens</span>
          </div>
          <textarea id="calc-sample-prompt" placeholder="Paste a system prompt or sample request to estimate token count..."></textarea>
        </div>
      </div>

      <div class="panel">
        <div class="cost-grid">
          <div class="metric-box primary">
            <div class="metric-label">Monthly cost</div>
            <div class="metric-value" id="out-month">$0.00</div>
          </div>
          <div class="metric-box">
            <div class="metric-label">Annual cost</div>
            <div class="metric-value" id="out-year">$0</div>
          </div>
          <div class="metric-box">
            <div class="metric-label">Daily cost</div>
            <div class="metric-value" id="out-day">$0.00</div>
          </div>
          <div class="metric-box">
            <div class="metric-label">Per request</div>
            <div class="metric-value" id="out-req">$0.00</div>
          </div>
        </div>

        <div class="rate-strip tabular">
          <span>Input: <strong id="out-rate-in">${fmtRate(defaultModel.inputPer1M)}</strong> / 1M</span>
          <span>Output: <strong id="out-rate-out">${fmtRate(defaultModel.outputPer1M)}</strong> / 1M</span>
          <span>Context: <strong id="out-ctx">${fmtCtx(defaultModel.contextLength)}</strong></span>
        </div>

        <h3 class="savings-heading">Switch &amp; Save Alternatives</h3>
        <div class="savings-list" id="savings-list">
          <div class="savings-item">
            <div>
              <strong>Loading live alternatives...</strong>
              <span class="savings-sub">Sorted by context fit and monthly savings</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>

${renderAdSlot(config)}

<section class="section" id="comparisons">
  <div class="container">
    <div class="section-head">
      <h2>Popular Head-to-Head Comparisons</h2>
      <p>${comparisons.length} auto-generated pricing breakdowns</p>
    </div>
    <div class="link-grid">
      ${comparisons
        .slice(0, 24)
        .map(
          (c) => `<a class="link-tile" href="${basePath}/compare/${c.slug}/">
        <strong>${esc(c.a.displayName)} vs ${esc(c.b.displayName)}</strong>
        <span>${fmtRate(c.a.blendedPer1M)} vs ${fmtRate(c.b.blendedPer1M)} blended / 1M</span>
      </a>`
        )
        .join('\n')}
    </div>
  </div>
</section>

<section class="section" id="models">
  <div class="container">
    <div class="section-head">
      <h2>Live LLM Pricing Directory</h2>
      <p id="table-count">Showing ${initialRows.length} of ${data.totalModels} models</p>
    </div>
    <div class="filter-bar">
      <input id="table-search" type="search" placeholder="Search model name or ID (e.g. gpt, claude, gemini, deepseek)">
      <select id="table-provider" aria-label="Filter by provider">
        <option value="">All providers</option>
      </select>
      <select id="table-tier" aria-label="Filter by tier">
        <option value="">All tiers</option>
        <option value="free">Free</option>
        <option value="budget">Budget</option>
        <option value="balanced">Balanced</option>
        <option value="flagship">Flagship</option>
      </select>
    </div>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th><button type="button" data-sort="displayName">Model</button></th>
            <th><button type="button" data-sort="providerName">Provider</button></th>
            <th class="num"><button type="button" data-sort="inputPer1M">Input / 1M</button></th>
            <th class="num"><button type="button" data-sort="outputPer1M">Output / 1M</button></th>
            <th class="num hide-sm"><button type="button" data-sort="contextLength">Context</button></th>
            <th class="hide-sm">Tier</th>
          </tr>
        </thead>
        <tbody id="models-tbody">
          ${initialRows
            .map(
              (m) => `<tr>
            <td><strong>${m.hasPage ? `<a href="${basePath}/models/${m.slug}/">${esc(m.displayName)}</a>` : esc(m.displayName)}</strong><br><span class="hint mono">${esc(m.id)}</span></td>
            <td>${esc(m.providerName)}</td>
            <td class="num">${fmtRate(m.inputPer1M)}</td>
            <td class="num">${fmtRate(m.outputPer1M)}</td>
            <td class="num hide-sm">${fmtCtx(m.contextLength)}</td>
            <td class="hide-sm"><span class="tier-tag tier-${esc(m.tier)}">${esc(m.tier)}</span></td>
          </tr>`
            )
            .join('\n')}
        </tbody>
      </table>
    </div>
  </div>
</section>

${renderAffiliates(config)}
${renderToolkitBanner(config, basePath)}
`;

  return wrapPage({
    config,
    basePath,
    title: `${config.siteName} — AI API Cost Calculator & Live LLM Pricing (${data.updatedAt})`,
    description: config.tagline,
    canonicalPath: '/',
    jsonLd,
    bodyHtml,
    defaultModelId: defaultModel.id,
  });
}

function buildModelPageHtml(config, basePath, data, model, allModels, comparisons) {
  const scenarios = [
    { label: 'Side project (10K req/mo)', reqs: 10_000, inTok: 1200, outTok: 400 },
    { label: 'Growing app (100K req/mo)', reqs: 100_000, inTok: 1500, outTok: 500 },
    { label: 'Production scale (1M req/mo)', reqs: 1_000_000, inTok: 1500, outTok: 500 },
  ];

  const cheaper = allModels
    .filter((m) => m.id !== model.id && m.blendedPer1M < model.blendedPer1M && m.blendedPer1M > 0)
    .sort((a, b) => b.contextLength - a.contextLength || a.blendedPer1M - b.blendedPer1M)
    .slice(0, 6);

  const relatedComparisons = comparisons
    .filter((c) => c.a.id === model.id || c.b.id === model.id)
    .slice(0, 12);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: `${model.providerName} ${model.displayName} API Pricing & Cost Calculator`,
    dateModified: data.updatedAt,
    about: model.id,
  };

  const bodyHtml = `
<div class="container">
  <div class="breadcrumb"><a href="${basePath}/">Home</a> / <a href="${basePath}/#models">Models</a> / ${esc(model.displayName)}</div>
  <section class="hero" style="padding-top:12px;">
    <h1>${esc(model.providerName)} ${esc(model.displayName)} API Pricing</h1>
    <p class="hero-sub">${esc(model.description || `Live token pricing, context window, and monthly cost estimates for ${model.id}.`)}</p>
    <p class="meta-line mono">${esc(model.id)} · Updated ${esc(data.updatedAt)}</p>
  </section>

  <section class="section" style="padding-top:10px;">
    <div class="cost-grid" style="grid-template-columns:repeat(auto-fit,minmax(180px,1fr));">
      <div class="metric-box primary">
        <div class="metric-label">Input / 1M tokens</div>
        <div class="metric-value">${fmtRate(model.inputPer1M)}</div>
      </div>
      <div class="metric-box">
        <div class="metric-label">Output / 1M tokens</div>
        <div class="metric-value">${fmtRate(model.outputPer1M)}</div>
      </div>
      <div class="metric-box">
        <div class="metric-label">Context window</div>
        <div class="metric-value">${fmtCtx(model.contextLength)}</div>
      </div>
      <div class="metric-box">
        <div class="metric-label">Max output</div>
        <div class="metric-value">${model.maxOutput ? fmtCtx(model.maxOutput) : '—'}</div>
      </div>
    </div>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Workload Scenario</th>
            <th class="num">Avg In / Out Tokens</th>
            <th class="num">Est. Monthly Cost</th>
            <th class="num">Est. Annual Cost</th>
          </tr>
        </thead>
        <tbody>
          ${scenarios
            .map((s) => {
              const mo = monthlyCost(model, s.inTok, s.outTok, s.reqs);
              return `<tr>
                <td><strong>${esc(s.label)}</strong></td>
                <td class="num">${s.inTok.toLocaleString()} / ${s.outTok.toLocaleString()}</td>
                <td class="num"><strong>${fmtUsd(mo)}</strong></td>
                <td class="num">${fmtUsd(mo * 12)}</td>
              </tr>`;
            })
            .join('\n')}
        </tbody>
      </table>
    </div>
  </section>

  ${
    cheaper.length
      ? `<section class="section">
    <div class="section-head">
      <h2>Cheaper Alternatives to ${esc(model.displayName)}</h2>
      <p>Lower blended token price sorted by context size</p>
    </div>
    <div class="link-grid">
      ${cheaper
        .map(
          (alt) => `<a class="link-tile" href="${alt.hasPage ? `${basePath}/models/${alt.slug}/` : `${basePath}/#calculator`}">
        <strong>${esc(alt.providerName)}: ${esc(alt.displayName)}</strong>
        <span>${fmtRate(alt.inputPer1M)} in · ${fmtRate(alt.outputPer1M)} out · ${fmtCtx(alt.contextLength)} ctx</span>
      </a>`
        )
        .join('\n')}
    </div>
  </section>`
      : ''
  }

  ${
    relatedComparisons.length
      ? `<section class="section">
    <div class="section-head">
      <h2>Compare ${esc(model.displayName)}</h2>
      <p>Side-by-side pricing tables</p>
    </div>
    <div class="link-grid">
      ${relatedComparisons
        .map(
          (c) => `<a class="link-tile" href="${basePath}/compare/${c.slug}/">
        <strong>${esc(c.a.displayName)} vs ${esc(c.b.displayName)}</strong>
        <span>${fmtRate(c.a.blendedPer1M)} vs ${fmtRate(c.b.blendedPer1M)} blended</span>
      </a>`
        )
        .join('\n')}
    </div>
  </section>`
      : ''
  }
</div>
${renderAffiliates(config)}
${renderToolkitBanner(config, basePath)}
`;

  return wrapPage({
    config,
    basePath,
    title: `${model.displayName} API Pricing (${fmtRate(model.inputPer1M)}/${fmtRate(model.outputPer1M)}) — ${config.siteName}`,
    description: `${model.providerName} ${model.displayName} costs ${fmtRate(model.inputPer1M)} per 1M input tokens and ${fmtRate(model.outputPer1M)} per 1M output tokens with a ${fmtCtx(model.contextLength)} context window.`,
    canonicalPath: `/models/${model.slug}/`,
    jsonLd,
    bodyHtml,
  });
}

function buildComparePageHtml(config, basePath, data, comp, allComparisons) {
  const { a, b } = comp;
  const baseReqs = 100_000;
  const moA = monthlyCost(a, 1500, 500, baseReqs);
  const moB = monthlyCost(b, 1500, 500, baseReqs);
  const diff = Math.abs(moA - moB);
  let verdict = `${a.displayName} and ${b.displayName} cost roughly the same at 100K requests/month.`;
  if (diff >= 0.01) {
    const winner = moA < moB ? a : b;
    const loser = moA < moB ? b : a;
    const pct = Math.round((diff / Math.max(moA, moB)) * 100);
    verdict = `<strong>${esc(winner.providerName)} ${esc(winner.displayName)}</strong> is <strong>${pct}% cheaper</strong> than ${esc(loser.displayName)} — saving <strong>${fmtUsd(diff)}/month</strong> at 100K requests (1,500 in / 500 out tokens).`;
  }

  const related = allComparisons
    .filter((c) => c.slug !== comp.slug && (c.a.id === a.id || c.b.id === a.id || c.a.id === b.id || c.b.id === b.id))
    .slice(0, 8);

  const bodyHtml = `
<div class="container">
  <div class="breadcrumb"><a href="${basePath}/">Home</a> / <a href="${basePath}/#comparisons">Comparisons</a> / ${esc(a.displayName)} vs ${esc(b.displayName)}</div>
  <section class="hero" style="padding-top:12px;">
    <h1>${esc(a.displayName)} vs ${esc(b.displayName)}: API Pricing</h1>
    <p class="hero-sub">Side-by-side token cost comparison between ${esc(a.providerName)} ${esc(a.displayName)} and ${esc(b.providerName)} ${esc(b.displayName)}.</p>
    <p class="meta-line">Updated ${esc(data.updatedAt)} from OpenRouter public catalog</p>
  </section>

  <div class="verdict-box">${verdict}</div>

  <section class="section" style="padding-top:8px;">
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Metric</th>
            <th class="num">${esc(a.displayName)}</th>
            <th class="num">${esc(b.displayName)}</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Provider</td>
            <td class="num">${esc(a.providerName)}</td>
            <td class="num">${esc(b.providerName)}</td>
          </tr>
          <tr>
            <td>Input price / 1M tokens</td>
            <td class="num"><strong>${fmtRate(a.inputPer1M)}</strong></td>
            <td class="num"><strong>${fmtRate(b.inputPer1M)}</strong></td>
          </tr>
          <tr>
            <td>Output price / 1M tokens</td>
            <td class="num"><strong>${fmtRate(a.outputPer1M)}</strong></td>
            <td class="num"><strong>${fmtRate(b.outputPer1M)}</strong></td>
          </tr>
          <tr>
            <td>Blended rate (3:1 in/out)</td>
            <td class="num">${fmtRate(a.blendedPer1M)}</td>
            <td class="num">${fmtRate(b.blendedPer1M)}</td>
          </tr>
          <tr>
            <td>Context window</td>
            <td class="num">${fmtCtx(a.contextLength)}</td>
            <td class="num">${fmtCtx(b.contextLength)}</td>
          </tr>
          <tr>
            <td>100K requests / mo (1.5K in / 500 out)</td>
            <td class="num">${fmtUsd(moA)}</td>
            <td class="num">${fmtUsd(moB)}</td>
          </tr>
          <tr>
            <td>1M requests / mo (1.5K in / 500 out)</td>
            <td class="num">${fmtUsd(moA * 10)}</td>
            <td class="num">${fmtUsd(moB * 10)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>

  <section class="section">
    <div class="section-head">
      <h2>Interactive Monthly Comparison</h2>
      <p>Adjust your real token averages</p>
    </div>
    <div class="panel" id="compare-calc"
         data-in-a="${a.inputPer1M}" data-out-a="${a.outputPer1M}" data-name-a="${esc(a.displayName)}"
         data-in-b="${b.inputPer1M}" data-out-b="${b.outputPer1M}" data-name-b="${esc(b.displayName)}">
      <div class="three-col field">
        <div>
          <label for="cmp-input">Input tokens / req</label>
          <input id="cmp-input" type="number" min="0" step="100" value="1500">
        </div>
        <div>
          <label for="cmp-output">Output tokens / req</label>
          <input id="cmp-output" type="number" min="0" step="50" value="500">
        </div>
        <div>
          <label for="cmp-reqs">Requests / day</label>
          <input id="cmp-reqs" type="number" min="0" step="50" value="1000">
        </div>
      </div>
      <div class="two-col" style="margin-top:12px;">
        <div class="metric-box">
          <div class="metric-label">${esc(a.displayName)} / month</div>
          <div class="metric-value" id="cmp-res-a">${fmtUsd(monthlyCost(a, 1500, 500, 30000))}</div>
        </div>
        <div class="metric-box">
          <div class="metric-label">${esc(b.displayName)} / month</div>
          <div class="metric-value" id="cmp-res-b">${fmtUsd(monthlyCost(b, 1500, 500, 30000))}</div>
        </div>
      </div>
      <p style="margin:12px 0 0;font-weight:700;color:var(--accent);" id="cmp-diff"></p>
    </div>
  </section>

  ${
    related.length
      ? `<section class="section">
    <div class="section-head">
      <h2>Related Comparisons</h2>
      <p>Explore other model matchups</p>
    </div>
    <div class="link-grid">
      ${related
        .map(
          (c) => `<a class="link-tile" href="${basePath}/compare/${c.slug}/">
        <strong>${esc(c.a.displayName)} vs ${esc(c.b.displayName)}</strong>
        <span>${fmtRate(c.a.blendedPer1M)} vs ${fmtRate(c.b.blendedPer1M)} blended</span>
      </a>`
        )
        .join('\n')}
    </div>
  </section>`
      : ''
  }
</div>
${renderAffiliates(config)}
${renderToolkitBanner(config, basePath)}
`;

  return wrapPage({
    config,
    basePath,
    title: `${a.displayName} vs ${b.displayName} API Pricing (${data.updatedAt}) — ${config.siteName}`,
    description: `Compare ${a.displayName} (${fmtRate(a.inputPer1M)}/${fmtRate(a.outputPer1M)}) vs ${b.displayName} (${fmtRate(b.inputPer1M)}/${fmtRate(b.outputPer1M)}) per 1M tokens with interactive monthly cost calculator.`,
    canonicalPath: `/compare/${comp.slug}/`,
    bodyHtml,
  });
}

function buildToolkitPageHtml(config, basePath) {
  const checkoutUrl = config.toolkit?.checkoutUrl || 'https://gumroad.com/';
  const bodyHtml = `
<div class="container">
  <div class="breadcrumb"><a href="${basePath}/">Home</a> / ${esc(config.toolkit.name)}</div>
  <section class="hero" style="padding-top:12px;">
    <h1>${esc(config.toolkit.name)}</h1>
    <p class="hero-sub">Stop waking up to surprise LLM API invoices. A zero-dependency Node.js spend monitor, GitHub Actions daily alert workflow, and multi-model cost planner.</p>
    <p class="meta-line">One-time purchase · ${esc(config.toolkit.price)} USD · No subscription required</p>
  </section>

  <section class="section" style="padding-top:10px;">
    <div class="calc-grid">
      <div class="panel">
        <h2 style="margin-top:0;font-size:19px;">What's Inside the Zip</h2>
        <ul style="padding-left:18px;margin:10px 0 18px;color:var(--ink-muted);">
          <li><strong>budget-guard.mjs</strong> — Zero-dependency Node.js 20+ CLI supporting OpenRouter API usage checks and local CSV/JSON logs.</li>
          <li><strong>daily-budget-check.yml</strong> — Drop-in GitHub Actions workflow running every morning on free runners.</li>
          <li><strong>cost-planner-template.csv</strong> — Google Sheets / Excel template with pre-built formulas for multi-model monthly spend projections.</li>
          <li><strong>README.md</strong> — 5-minute setup guide with Slack and Discord webhook examples.</li>
        </ul>
        <a class="btn btn-primary" href="${esc(checkoutUrl)}" target="_blank" rel="noopener">Get the Kit — ${esc(config.toolkit.price)}</a>
        <p class="hint" style="margin-top:8px;">Delivered as an instant downloadable ZIP file.</p>
      </div>

      <div class="panel">
        <h2 style="margin-top:0;font-size:19px;">Sample Alert Output</h2>
        <pre class="code-block">[AI API Budget Guard] Status: WARNING
Source: OpenRouter API (/api/v1/auth/key)
Daily:   $4.35 / $5.00 (87%)
Monthly: $68.40 / $100.00 (68.4%)
Alerts:
  - Daily spend $4.35 reached 87% of $5.00</pre>
        <p class="hint">Exit code <code>0</code> on OK/WARNING, <code>2</code> on CRITICAL so CI workflows can trigger downstream actions.</p>
      </div>
    </div>
  </section>
</div>
${renderAffiliates(config)}
`;

  return wrapPage({
    config,
    basePath,
    title: `${config.toolkit.name} (${config.toolkit.price}) — ${config.siteName}`,
    description: config.toolkit.subtitle,
    canonicalPath: '/toolkit/',
    bodyHtml,
  });
}

async function writeFileEnsured(target, content) {
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, content, 'utf8');
}

async function main() {
  const config = JSON.parse(await fs.readFile(path.join(ROOT, 'config', 'monetization.json'), 'utf8'));
  const data = JSON.parse(await fs.readFile(path.join(ROOT, 'data', 'models.json'), 'utf8'));

  const baseUrl = config.baseUrl.replace(/\/+$/, '');
  const basePath = new URL(baseUrl).pathname.replace(/\/+$/, '');
  config._updatedAt = data.updatedAt;
  config._totalModels = data.totalModels;

  // Prepare clean dist directory
  await fs.rm(DIST, { recursive: true, force: true });
  await fs.mkdir(path.join(DIST, 'assets'), { recursive: true });
  await fs.mkdir(path.join(DIST, 'data'), { recursive: true });

  // Copy static assets
  await fs.copyFile(path.join(ROOT, 'src', 'styles.css'), path.join(DIST, 'assets', 'styles.css'));
  await fs.copyFile(path.join(ROOT, 'src', 'app.js'), path.join(DIST, 'assets', 'app.js'));
  await fs.writeFile(path.join(DIST, '.nojekyll'), '', 'utf8');

  // Choose top models for individual pages and head-to-head comparisons
  const featuredModels = pickTopModels(data.models, MAX_MODEL_PAGES);
  const featuredIds = new Set(featuredModels.map((m) => m.id));
  for (const m of data.models) {
    m.hasPage = featuredIds.has(m.id);
  }

  // Write models.json with hasPage flags to dist/data
  await fs.writeFile(path.join(DIST, 'data', 'models.json'), `${JSON.stringify(data)}\n`, 'utf8');

  const seedModels = featuredModels.slice(0, COMPARE_SEED_COUNT);
  const comparisons = [];
  for (let i = 0; i < seedModels.length; i++) {
    for (let j = i + 1; j < seedModels.length; j++) {
      const a = seedModels[i];
      const b = seedModels[j];
      comparisons.push({
        slug: `${a.slug}-vs-${b.slug}`,
        a,
        b,
      });
    }
  }

  // Build pages
  await writeFileEnsured(path.join(DIST, 'index.html'), buildHomeHtml(config, basePath, data, featuredModels, comparisons));
  await writeFileEnsured(path.join(DIST, 'toolkit', 'index.html'), buildToolkitPageHtml(config, basePath));

  for (const model of featuredModels) {
    await writeFileEnsured(
      path.join(DIST, 'models', model.slug, 'index.html'),
      buildModelPageHtml(config, basePath, data, model, data.models, comparisons)
    );
  }

  for (const comp of comparisons) {
    await writeFileEnsured(
      path.join(DIST, 'compare', comp.slug, 'index.html'),
      buildComparePageHtml(config, basePath, data, comp, comparisons)
    );
  }

  // Sitemap & robots.txt
  const urls = [
    '/',
    '/toolkit/',
    ...featuredModels.map((m) => `/models/${m.slug}/`),
    ...comparisons.map((c) => `/compare/${c.slug}/`),
  ];

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${esc(`${baseUrl}${u}`)}</loc>
    <lastmod>${esc(data.updatedAt)}</lastmod>
  </url>`
  )
  .join('\n')}
</urlset>
`;
  await fs.writeFile(path.join(DIST, 'sitemap.xml'), sitemap, 'utf8');

  const robots = `User-agent: *\nAllow: /\nSitemap: ${baseUrl}/sitemap.xml\n`;
  await fs.writeFile(path.join(DIST, 'robots.txt'), robots, 'utf8');

  console.log(
    `Built dist/: 1 home, 1 toolkit, ${featuredModels.length} model pages, ${comparisons.length} compare pages, ${urls.length} sitemap URLs.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
