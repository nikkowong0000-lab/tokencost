import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

const TOP_PROVIDERS = ['openai', 'anthropic', 'google', 'deepseek', 'x-ai', 'meta-llama', 'mistralai', 'qwen'];
const MAX_MODEL_PAGES = 60;
const COMPARE_SEED_COUNT = 16; // 16 * 15 / 2 = 120 comparison pages
const NOISY_ID_RE = /(:free|:batch|:exacto|:extended|:tee|-tee$|-batch$|guard|embed|moderation|audio|image|vision-exp|-cyber$)/i;

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatSavingsPct(cheaper, pricier) {
  if (!Number.isFinite(cheaper) || !Number.isFinite(pricier) || pricier <= 0) return '0%';
  if (cheaper <= 0) return '100%';
  const raw = ((pricier - cheaper) / pricier) * 100;
  if (raw >= 99) return `${Math.min(99.99, raw).toFixed(2)}%`;
  return `${Math.round(raw)}%`;
}

function formatModelLabel(providerName, displayName) {
  const p = String(providerName || '').trim();
  const d = String(displayName || '').trim();
  if (!p) return d;
  if (d.toLowerCase().startsWith(p.toLowerCase())) return d;
  return `${p} ${d}`;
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

function canonicalBaseId(id) {
  return id.replace(/-\d{4}(-\d{2})?(-\d{2})?$/, '').replace(/-\d{4}$/, '');
}

function pickTopModels(models, limit) {
  const cleanMajor = models.filter(
    (m) => TOP_PROVIDERS.includes(m.provider) && m.blendedPer1M > 0 && !NOISY_ID_RE.test(m.id)
  );
  const picked = [];
  const used = new Set();
  const usedCanonical = new Set();

  // Round-robin across major providers, skipping noisy variants & dated duplicates
  for (let round = 0; round < 14 && picked.length < limit; round++) {
    for (const p of TOP_PROVIDERS) {
      const candidates = cleanMajor.filter(
        (m) => m.provider === p && !used.has(m.id) && !usedCanonical.has(canonicalBaseId(m.id))
      );
      if (!candidates.length) continue;
      const choice = candidates[0];
      picked.push(choice);
      used.add(choice.id);
      usedCanonical.add(canonicalBaseId(choice.id));
      if (picked.length >= limit) break;
    }
  }

  // Fallback fill from remaining clean paid major models if needed
  for (const m of cleanMajor) {
    if (picked.length >= limit) break;
    if (!used.has(m.id)) {
      picked.push(m);
      used.add(m.id);
    }
  }

  for (const m of models) {
    if (picked.length >= limit) break;
    if (!used.has(m.id) && !NOISY_ID_RE.test(m.id)) {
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
    <nav class="nav-links" id="site-nav" aria-label="Primary">
      <a href="${basePath}/#calculator" data-i18n="navCalc">Calculator</a>
      <a href="${basePath}/#compare-chart" data-i18n="navChart">Chart</a>
      <a href="${basePath}/#models" data-i18n="navPricing">Pricing</a>
      <a href="${basePath}/#comparisons" data-i18n="navCompare">Comparisons</a>
      <a href="${basePath}/toolkit/" data-i18n="navToolkit">Budget Kit</a>
    </nav>
    <div class="header-controls">
      <select id="currency-select" class="currency-select" aria-label="Currency">
        <option value="USD">USD</option>
        <option value="TWD">TWD</option>
        <option value="EUR">EUR</option>
        <option value="JPY">JPY</option>
      </select>
      <button type="button" id="lang-toggle" class="theme-toggle" aria-label="Toggle language">繁中</button>
      <button type="button" id="theme-toggle" class="theme-toggle" aria-label="Toggle color theme">Dark</button>
      <button type="button" id="nav-toggle" class="nav-toggle" aria-expanded="false" aria-controls="site-nav" data-i18n="navMenu">Menu</button>
    </div>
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
      <a href="${basePath}/trimmer/">Prompt Trimmer</a> <a href="${basePath}/api-budget-calculator/">API budget calculator</a> <a href="${basePath}/sitemap.xml">Sitemap</a>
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
        <a href="${basePath}/api-budget-calculator/">Check your monthly spend for free →</a>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;">
        <a class="btn btn-primary" href="${basePath}/toolkit/">See What's Included</a>
      </div>
    </div>
  </div>
</section>`;
}

const THEME_INIT_SCRIPT = `<script>(function(){try{var s=localStorage.getItem('tokencost-theme');var t=s||(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.setAttribute('data-theme',t);}catch(e){}})();</script>`;

function wrapPage({ config, basePath, title, description, canonicalPath, jsonLd, bodyHtml, defaultModelId = '', hasStickyBar = false }) {
  const canonicalUrl = `${config.baseUrl.replace(/\/+$/, '')}${canonicalPath}`;
  const ldScript = jsonLd
    ? `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`
    : '';
  const adScript =
    config.ads?.enabled && config.ads?.clientId
      ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(config.ads.clientId)}" crossorigin="anonymous"></script>`
      : '';

  const primaryAffiliate = (config.affiliates || []).find((a) => a.enabled) || null;
  const toolkitMeta = config.toolkit?.enabled
    ? {
        name: config.toolkit.name,
        price: config.toolkit.price,
        url: config.toolkit.status === 'live' ? config.toolkit.checkoutUrl : `${basePath}/toolkit/`,
        live: config.toolkit.status === 'live',
      }
    : null;
  const clientCfg = {
    basePath,
    defaultModelId,
    updatedAt: config._updatedAt,
    primaryAffiliate: primaryAffiliate ? { name: primaryAffiliate.name, url: primaryAffiliate.url } : null,
    toolkit: toolkitMeta,
  };
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  ${canonicalPath === "/" ? '<meta name="google-site-verification" content="nK0xWXuE3GE7S9MW4FxcdwEiPx4rahfj904gOsZX_so" />' : ""}
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${esc(canonicalUrl)}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${esc(canonicalUrl)}">
  <meta name="twitter:card" content="summary">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  ${THEME_INIT_SCRIPT}
  <link rel="stylesheet" href="${basePath}/assets/styles.css?v=${esc(config._cssHash || '1')}">
  ${ldScript}
  ${adScript}
</head>
<body${hasStickyBar ? ' class="has-sticky-bar"' : ''}>
  ${renderHeader(config, basePath)}
  <main>
    ${bodyHtml}
  </main>
  ${renderFooter(config, basePath, config._updatedAt, config._totalModels)}
  <script>window.__TOKENCOST__ = ${JSON.stringify(clientCfg)};</script>
  <script src="${basePath}/assets/app.js?v=${esc(config._jsHash || '1')}" defer></script>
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
    <h1 data-i18n="heroTitle">AI API Cost Workbench</h1>
    <p class="hero-sub" data-i18n="heroSub">Estimate monthly API spend across ${data.totalModels} LLMs — model multi-step agent loops, cache hits, and hybrid model routing with live daily pricing.</p>
    <a href="${basePath}/api-budget-calculator/">Have a usage log? Forecast your month-end bill →</a>
    <p class="meta-line">Synced ${esc(data.updatedAt)} from OpenRouter public catalog · ${data.providers.length} providers · Press <code>/</code> to search models</p>
    <p class="fx-note" id="fx-note" hidden></p>
  </div>
</section>

<section class="section" id="calculator" style="padding-top:6px;">
  <div class="container">
    <div class="preset-bar" id="calc-presets" role="group" aria-label="Workload presets">
      <span class="preset-label" data-i18n="presetLabel">Presets:</span>
      <button type="button" class="preset-chip" data-preset="coding-agent">Coding Agent</button>
      <button type="button" class="preset-chip" data-preset="support-bot">Support Chatbot</button>
      <button type="button" class="preset-chip" data-preset="rag-qa">RAG Q&amp;A</button>
      <button type="button" class="preset-chip" data-preset="batch-sum">Batch Summarizer</button>
      <button type="button" class="preset-chip" data-preset="personal">Personal Assistant</button>
    </div>

    <div class="calc-grid">
      <div class="panel">
        <div class="quick-picks" id="model-quick-picks" aria-label="Quick pick popular providers"></div>

        <div class="two-col field">
          <div>
            <label for="calc-provider" data-i18n="labelProvider">Provider</label>
            <select id="calc-provider">
              <option value="">All providers</option>
            </select>
          </div>
          <div>
            <label for="calc-model-filter" data-i18n="labelQuickFilter">Filter models</label>
            <input id="calc-model-filter" type="search" placeholder="Filter ${data.totalModels} models...">
          </div>
        </div>

        <div class="field">
          <label for="calc-model" data-i18n="labelModel">Primary model</label>
          <select id="calc-model">
            <option value="${esc(defaultModel.id)}">${esc(defaultModel.providerName)}: ${esc(defaultModel.displayName)}</option>
          </select>
        </div>

        <div class="field">
          <div class="field-row">
            <label for="calc-daily-reqs" id="daily-reqs-label">Daily requests</label>
            <span class="hint tabular" data-i18n="hint30DayMonth">30-day month</span>
          </div>
          <div class="two-col" style="grid-template-columns:120px 1fr;align-items:center;">
            <input id="calc-daily-reqs" type="number" min="0" step="10" value="1000">
            <input id="calc-daily-range" type="range" min="10" max="50000" step="10" value="1000" aria-label="Daily requests slider">
          </div>
        </div>

        <button type="button" class="advanced-toggle" id="btn-toggle-advanced" aria-expanded="false" aria-controls="advanced-controls" data-i18n="btnAdvancedOpen">Advanced: Agent, Tokens &amp; Cache</button>

        <div class="advanced-controls" id="advanced-controls" hidden>
          <div class="mode-tabs" role="tablist" aria-label="Workload mode">
            <button type="button" class="mode-tab active" role="tab" aria-selected="true" data-mode="single" data-i18n="modeSingle">Single Call</button>
            <button type="button" class="mode-tab" role="tab" aria-selected="false" data-mode="chat" data-i18n="modeChat">Multi-Turn Chat</button>
            <button type="button" class="mode-tab" role="tab" aria-selected="false" data-mode="agent" data-i18n="modeAgent">Agent Loop</button>
          </div>
          <p class="mode-explainer" id="mode-explainer">One prompt in, one response out — ideal for extraction, summarization, and classification.</p>

          <div class="field">
            <div class="field-row">
              <label for="calc-input-tokens" id="input-tokens-label">Input tokens / request</label>
              <span class="hint tabular" data-i18n="hintPromptContext">Prompt + context</span>
            </div>
            <div class="two-col" style="grid-template-columns:120px 1fr;align-items:center;">
              <input id="calc-input-tokens" type="number" min="0" step="100" value="1500">
              <input id="calc-input-range" type="range" min="100" max="50000" step="100" value="1500" aria-label="Input tokens slider">
            </div>
          </div>

          <div class="field">
            <div class="field-row">
              <label for="calc-output-tokens" data-i18n="labelOutTok">Output tokens / turn</label>
              <span class="hint tabular" data-i18n="hintGenerated">Generated completion</span>
            </div>
            <div class="two-col" style="grid-template-columns:120px 1fr;align-items:center;">
              <input id="calc-output-tokens" type="number" min="0" step="50" value="500">
              <input id="calc-output-range" type="range" min="50" max="16000" step="50" value="500" aria-label="Output tokens slider">
            </div>
          </div>

          <div class="field mode-fields" id="mode-chat-fields" hidden>
            <div class="field-row">
              <label for="calc-turns" data-i18n="labelTurns">Turns per conversation</label>
              <span class="hint">Cumulative history</span>
            </div>
            <input id="calc-turns" type="number" min="1" max="100" step="1" value="6">
          </div>

          <div class="field mode-fields" id="mode-agent-fields" hidden>
            <div class="two-col">
              <div>
                <label for="calc-steps" data-i18n="labelSteps">Tool steps / task</label>
                <input id="calc-steps" type="number" min="1" max="100" step="1" value="8">
              </div>
              <div>
                <label for="calc-step-add" data-i18n="labelStepAdd">Tokens added / step</label>
                <input id="calc-step-add" type="number" min="0" step="100" value="1200">
              </div>
            </div>
          </div>

          <div class="field">
            <div class="field-row">
              <label for="calc-cache-pct" data-i18n="labelCache">Prompt cache hit rate</label>
              <span class="hint tabular" id="cache-pct-label">0%</span>
            </div>
            <input id="calc-cache-pct" type="range" min="0" max="95" step="5" value="0" aria-label="Prompt cache hit percentage">
            <div class="cache-info" id="cache-info"></div>
          </div>

          <div class="field">
            <div class="field-row">
              <label for="calc-sample-prompt" data-i18n="labelSamplePrompt">Optional: paste sample prompt</label>
              <span id="prompt-token-estimate" class="hint">Paste text to auto-fill input tokens</span>
            </div>
            <textarea id="calc-sample-prompt" placeholder="Paste a system prompt or sample request to estimate token count..."></textarea>
            <div class="prompt-tools">
              <span class="hint" data-i18n="hintLocalTokens">Counts English, code, and CJK tokens locally</span>
              <div style="display:flex;gap:6px;">
                <a href="${basePath}/trimmer/">Prompt Trimmer</a> <button type="button" class="btn btn-sm" id="btn-trim-prompt" data-i18n="btnTrim">Trim Whitespace</button>
                <button type="button" class="btn btn-sm" id="btn-clear-prompt" data-i18n="btnClear">Clear</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="capacity-warning" id="capacity-warning" role="alert" hidden></div>
        <div class="cost-grid">
          <div class="metric-box primary">
            <div class="metric-label" data-i18n="metricMonth">Monthly cost (30d)</div>
            <div class="metric-value" id="out-month">$0.00</div>
          </div>
          <div class="metric-box">
            <div class="metric-label" data-i18n="metricYear">Annual cost (365d)</div>
            <div class="metric-value" id="out-year">$0</div>
          </div>
          <div class="metric-box">
            <div class="metric-label" data-i18n="metricDay">Daily cost</div>
            <div class="metric-value" id="out-day">$0.00</div>
          </div>
          <div class="metric-box">
            <div class="metric-label" id="out-unit-label">Per request</div>
            <div class="metric-value" id="out-req">$0.00</div>
          </div>
        </div>

        <div class="rate-strip tabular">
          <span>Input: <strong id="out-rate-in">${fmtRate(defaultModel.inputPer1M)}</strong>/1M</span>
          <span>Output: <strong id="out-rate-out">${fmtRate(defaultModel.outputPer1M)}</strong>/1M</span>
          <span>Context: <strong id="out-ctx">${fmtCtx(defaultModel.contextLength)}</strong></span>
        </div>

        <div class="token-volume-summary" id="token-volume-summary">
          <span>Monthly token volume loading...</span>
        </div>

        <div class="contextual-guard-cta" id="contextual-guard-cta" hidden></div>

        <div class="breakeven-box" id="breakeven-box">
          <div class="breakeven-row"><span>vs $20/mo Pro plan</span><strong>Calculating...</strong></div>
          <div class="breakeven-row"><span>vs $200/mo Max plan</span><strong>Calculating...</strong></div>
        </div>

        <div class="action-row">
          <button type="button" class="btn btn-sm" id="btn-breakdown" aria-expanded="false" aria-controls="breakdown-panel" data-i18n="btnBreakdown">View breakdown</button>
          <button type="button" class="btn btn-sm" id="btn-copy-link" data-i18n="btnShare">Copy Share Link</button>
          <button type="button" class="btn btn-sm" id="btn-copy-md" data-i18n="btnMd">Copy Markdown</button>
          <button type="button" class="btn btn-sm" id="btn-export-csv" data-i18n="btnCsv">Export CSV</button>
        </div>

        <div class="breakdown-panel" id="breakdown-panel" hidden></div>

        <h3 class="savings-heading" data-i18n="savingsTitle">Switch &amp; Save Alternatives</h3>
        <div class="savings-list" id="savings-list">
          <div class="savings-item">
            <div>
              <strong>Loading live alternatives...</strong>
              <span class="savings-sub">Sorted by context fit and monthly savings</span>
            </div>
          </div>
        </div>

        <div class="router-box">
          <h3 data-i18n="routerTitle">Hybrid Model Router</h3>
          <p data-i18n="routerDesc">Split traffic between your primary model and a secondary model to compare combined monthly spend.</p>
          <div class="field" style="margin-bottom:8px;">
            <label for="router-budget-model" data-i18n="routerModel">Secondary model</label>
            <select id="router-budget-model"></select>
          </div>
          <div class="field" style="margin-bottom:0;">
            <div class="field-row">
              <label for="router-pct" data-i18n="routerPct">Traffic routed to secondary model</label>
              <span class="hint tabular" id="router-pct-label">75%</span>
            </div>
            <input id="router-pct" type="range" min="0" max="95" step="5" value="75">
          </div>
          <div class="router-metrics">
            <div class="router-metric"><span data-i18n="routerPrimary">Pure Primary</span><strong id="router-primary-cost">$0.00</strong></div>
            <div class="router-metric"><span data-i18n="routerHybrid">Hybrid Split</span><strong id="router-hybrid-cost">$0.00</strong></div>
            <div class="router-metric" id="router-saved-card"><span id="router-saved-label">Monthly Diff</span><strong id="router-saved-cost">$0.00</strong></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>

<section class="section" id="compare-chart">
  <div class="container">
    <div class="section-head">
      <div>
        <h2 data-i18n="chartTitle">Cross-Provider Cost at This Exact Workload</h2>
        <p data-i18n="chartDesc">Click any bar to switch the active model</p>
      </div>
      <div class="scale-toggle" id="chart-scale-toggle" role="group" aria-label="Chart scale">
        <button type="button" class="active" data-chart-scale="linear">Linear</button>
        <button type="button" data-chart-scale="log">Log</button>
      </div>
    </div>
    <div class="panel">
      <div class="chart-list" id="live-chart">
        <p class="hint" style="margin:0;">Loading live cross-provider comparison...</p>
      </div>
    </div>
  </div>
</section>

${renderAdSlot(config)}

<section class="section" id="comparisons">
  <div class="container">
    <div class="section-head">
      <h2 data-i18n="compTitle">Popular Head-to-Head Comparisons</h2>
      <p>${comparisons.length} auto-generated pricing breakdowns</p>
    </div>
    <div class="link-grid">
      ${comparisons
        .slice(0, 24)
        .map(
          (c) => `<a class="link-tile" href="${basePath}/compare/${c.slug}/">
        <strong>${esc(c.a.displayName)} vs ${esc(c.b.displayName)}</strong>
        <span data-blended-a="${c.a.blendedPer1M}" data-blended-b="${c.b.blendedPer1M}">${fmtRate(c.a.blendedPer1M)} vs ${fmtRate(c.b.blendedPer1M)} blended 3:1 / 1M</span>
      </a>`
        )
        .join('\n')}
    </div>
  </div>
</section>

<section class="section" id="models">
  <div class="container">
    <div class="section-head">
      <h2 data-i18n="dirTitle">Live LLM Pricing Directory</h2>
      <p id="table-count">Showing ${initialRows.length} of ${data.totalModels} models</p>
    </div>
    <div class="filter-bar">
      <input id="table-search" type="search" placeholder="Search model name or ID (press / to focus)">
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
            <th class="num">Action</th>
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
            <td class="num"><button type="button" class="btn btn-sm" data-table-calc="${esc(m.id)}">Calc</button></td>
          </tr>`
            )
            .join('\n')}
        </tbody>
      </table>
    </div>
    <div class="table-more-wrap">
      <button type="button" class="btn btn-sm" id="btn-show-more-models" hidden>Show more models</button>
    </div>
  </div>
</section>

${renderAffiliates(config)}
${renderToolkitBanner(config, basePath)}
<div class="mobile-sticky-bar" id="mobile-sticky-bar" aria-live="polite">
  <div class="mobile-sticky-meta">
    <div class="mobile-sticky-label" data-i18n="metricMonth">Monthly cost</div>
    <div class="mobile-sticky-values">
      <strong id="mobile-out-month">$0.00</strong>
      <span class="mobile-sticky-delta" id="mobile-router-delta"></span>
    </div>
  </div>
  <a href="#out-month" class="btn btn-primary btn-sm" data-i18n="btnDetails">Details</a>
</div>
`;

  return wrapPage({
    config,
    basePath,
    title: `${config.siteName} — AI API Cost Workbench & Live LLM Pricing (${data.updatedAt})`,
    description: config.tagline,
    canonicalPath: '/',
    jsonLd,
    bodyHtml,
    defaultModelId: defaultModel.id,
    hasStickyBar: true,
  });
}

function buildModelPageHtml(config, basePath, data, model, allModels, comparisons) {
  const scenarios = [
    { label: 'Side project (10K req/mo)', reqs: 10_000, inTok: 1200, outTok: 400 },
    { label: 'Growing app (100K req/mo)', reqs: 100_000, inTok: 1500, outTok: 500 },
    { label: 'Production scale (1M req/mo)', reqs: 1_000_000, inTok: 1500, outTok: 500 },
  ];

  const cheaper = allModels
    .filter((m) => m.id !== model.id && m.blendedPer1M < model.blendedPer1M && m.blendedPer1M > 0 && !NOISY_ID_RE.test(m.id))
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

    <div class="table-wrap" style="margin-bottom:16px;">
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
    <a class="btn btn-primary btn-sm" href="${basePath}/?m=${encodeURIComponent(model.id)}#calculator">Open ${esc(model.displayName)} in Workbench</a>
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
          (alt) => `<a class="link-tile" href="${alt.hasPage ? `${basePath}/models/${alt.slug}/` : `${basePath}/?m=${encodeURIComponent(alt.id)}#calculator`}">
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
  const labelA = formatModelLabel(a.providerName, a.displayName);
  const labelB = formatModelLabel(b.providerName, b.displayName);
  let verdict = `${esc(labelA)} and ${esc(labelB)} cost roughly the same at 100,000 requests/month (1,500 in / 500 out).`;
  if (diff >= 0.01) {
    const winner = moA < moB ? a : b;
    const loser = moA < moB ? b : a;
    const winnerLabel = formatModelLabel(winner.providerName, winner.displayName);
    const loserLabel = formatModelLabel(loser.providerName, loser.displayName);
    const pctStr = formatSavingsPct(Math.min(moA, moB), Math.max(moA, moB));
    verdict = `<strong>${esc(winnerLabel)}</strong> is <strong>${pctStr} cheaper</strong> than ${esc(loserLabel)} — saving <strong>${fmtUsd(diff)}/month</strong> at 100,000 requests (1,500 in / 500 out tokens).`;
  }

  const related = allComparisons
    .filter((c) => c.slug !== comp.slug && (c.a.id === a.id || c.b.id === a.id || c.a.id === b.id || c.b.id === b.id))
    .slice(0, 8);

  const bodyHtml = `
<div class="container">
  <div class="breadcrumb"><a href="${basePath}/" data-i18n="navHome">Home</a> / <a href="${basePath}/#comparisons" data-i18n="navCompare">Comparisons</a> / ${esc(a.displayName)} vs ${esc(b.displayName)}</div>
  <section class="hero" style="padding-top:12px;">
    <h1>${esc(a.displayName)} vs ${esc(b.displayName)}: <span data-i18n="cmpApiPricing">API Pricing</span></h1>
    <p class="hero-sub">${esc(labelA)} vs ${esc(labelB)} — <span data-i18n="cmpSubtitle">side-by-side token rates and monthly workload cost.</span></p>
    <p class="meta-line">Updated ${esc(data.updatedAt)} from OpenRouter public catalog</p>
    <p class="fx-note" id="fx-note" hidden></p>
  </section>

  <div class="verdict-box" id="compare-verdict"
       data-mo-a="${moA}" data-mo-b="${moB}"
       data-label-a="${esc(labelA)}" data-label-b="${esc(labelB)}">${verdict}</div>

  <section class="section" style="padding-top:8px;">
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th data-i18n="cmpColMetric">Metric</th>
            <th class="num">${esc(a.displayName)}</th>
            <th class="num">${esc(b.displayName)}</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td data-i18n="labelProvider">Provider</td>
            <td class="num">${esc(a.providerName)}</td>
            <td class="num">${esc(b.providerName)}</td>
          </tr>
          <tr>
            <td data-i18n="cmpRowInput">Input price / 1M tokens</td>
            <td class="num"><strong data-rate-usd="${a.inputPer1M}">${fmtRate(a.inputPer1M)}</strong></td>
            <td class="num"><strong data-rate-usd="${b.inputPer1M}">${fmtRate(b.inputPer1M)}</strong></td>
          </tr>
          <tr>
            <td data-i18n="cmpRowOutput">Output price / 1M tokens</td>
            <td class="num"><strong data-rate-usd="${a.outputPer1M}">${fmtRate(a.outputPer1M)}</strong></td>
            <td class="num"><strong data-rate-usd="${b.outputPer1M}">${fmtRate(b.outputPer1M)}</strong></td>
          </tr>
          <tr>
            <td data-i18n="cmpRowBlended">Blended rate (3:1 in/out)</td>
            <td class="num" data-rate-usd="${a.blendedPer1M}">${fmtRate(a.blendedPer1M)}</td>
            <td class="num" data-rate-usd="${b.blendedPer1M}">${fmtRate(b.blendedPer1M)}</td>
          </tr>
          <tr>
            <td data-i18n="cmpRowCtx">Context window</td>
            <td class="num">${fmtCtx(a.contextLength)}</td>
            <td class="num">${fmtCtx(b.contextLength)}</td>
          </tr>
          <tr>
            <td data-i18n="cmpRow100k">100,000 req/mo (3,333/day · 1,500 in / 500 out)</td>
            <td class="num" data-usd="${moA}">${fmtUsd(moA)}</td>
            <td class="num" data-usd="${moB}">${fmtUsd(moB)}</td>
          </tr>
          <tr>
            <td data-i18n="cmpRow1m">1,000,000 req/mo (33,333/day · 1,500 in / 500 out)</td>
            <td class="num" data-usd="${moA * 10}">${fmtUsd(moA * 10)}</td>
            <td class="num" data-usd="${moB * 10}">${fmtUsd(moB * 10)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>

  <section class="section">
    <div class="section-head">
      <div>
        <h2 data-i18n="cmpCalcTitle">Interactive Monthly Comparison</h2>
        <p data-i18n="cmpCalcDesc">Single-call estimate — adjust your own token averages</p>
      </div>
      <button type="button" class="btn btn-sm" id="btn-apply-top-scenario" data-i18n="btnApplyTop100k">Apply top 100K/mo scenario</button>
    </div>
    <div class="panel" id="compare-calc"
         data-in-a="${a.inputPer1M}" data-out-a="${a.outputPer1M}" data-name-a="${esc(labelA)}"
         data-in-b="${b.inputPer1M}" data-out-b="${b.outputPer1M}" data-name-b="${esc(labelB)}">
      <div class="cmp-workbench-banner" id="cmp-workbench-banner" hidden></div>
      <p class="cmp-usage-summary" id="cmp-usage-summary">Monthly volume: 30,000 req/mo (1,000/day · 1,500 in / 500 out)</p>
      <div class="three-col field">
        <div>
          <label for="cmp-input" data-i18n="inSingle">Input tokens / req</label>
          <input id="cmp-input" type="number" min="0" step="100" value="1500">
        </div>
        <div>
          <label for="cmp-output" data-i18n="labelOutTok">Output tokens / req</label>
          <input id="cmp-output" type="number" min="0" step="50" value="500">
        </div>
        <div>
          <label for="cmp-reqs" data-i18n="reqsSingle">Requests / day</label>
          <input id="cmp-reqs" type="number" min="0" step="any" value="1000">
        </div>
      </div>
      <div class="two-col" style="margin-top:12px;">
        <div class="metric-box">
          <div class="metric-label">${esc(a.displayName)} / <span data-i18n="cmpPerMonth30d">month (30d)</span></div>
          <div class="metric-value" id="cmp-res-a">${fmtUsd(monthlyCost(a, 1500, 500, 30000))}</div>
        </div>
        <div class="metric-box">
          <div class="metric-label">${esc(b.displayName)} / <span data-i18n="cmpPerMonth30d">month (30d)</span></div>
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
      <h2 data-i18n="cmpRelatedTitle">Related Comparisons</h2>
      <p data-i18n="cmpRelatedDesc">Explore other model matchups</p>
    </div>
    <div class="link-grid">
      ${related
        .map(
          (c) => `<a class="link-tile" href="${basePath}/compare/${c.slug}/">
        <strong>${esc(c.a.displayName)} vs ${esc(c.b.displayName)}</strong>
        <span data-blended-a="${c.a.blendedPer1M}" data-blended-b="${c.b.blendedPer1M}">${fmtRate(c.a.blendedPer1M)} vs ${fmtRate(c.b.blendedPer1M)} blended 3:1 / 1M</span>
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
  const bp = config.boilerplate?.enabled ? config.boilerplate : null;
  const bodyHtml = `
<div class="container">
  <div class="breadcrumb"><a href="${basePath}/">Home</a> / Digital Kits</div>
  <section class="hero" style="padding-top:12px;">
    <h1>${esc(config.toolkit.name)}</h1>
    <p class="hero-sub">Check spend on a schedule. Alerts do not stop requests. A zero-dependency Node.js spend monitor, GitHub Actions daily alert workflow, and multi-model cost planner.</p>
    <p class="meta-line">One-time purchase · ${esc(config.toolkit.price)} USD · No subscription required</p>
  </section>

  <section class="section" style="padding-top:10px;">
    <div class="calc-grid">
      <div class="panel">
        <h2 style="margin-top:0;font-size:19px;">What you get in version 3.0</h2>
        <ul style="padding-left:18px;margin:10px 0 18px;color:var(--ink-muted);">
          <li><strong>Offline dashboard</strong> — Choose a project and simulate future cuts. Export a Markdown action plan and JSON report. <a href="${basePath}/api-budget-calculator/">Try the free calculator</a>.</li>
          <li><strong>budget-guard.mjs + analyze.mjs</strong> — Zero-dependency Node.js 22 CLI supporting OpenRouter API usage checks and local CSV/JSON logs.</li>
          <li><strong>daily-budget-check.yml</strong> — Schedule a daily check with GitHub Actions. Runner usage depends on your account limits.</li>
          <li><strong>cost-planner-template.csv</strong> — Google Sheets / Excel template with pre-built formulas for multi-model monthly spend projections.</li>
          <li><strong>README.md</strong> — Setup guide for scheduled checks and webhook alerts.</li>
        </ul>
        ${config.toolkit.status === 'live' ? `<a class="btn btn-primary" href="${esc(checkoutUrl)}?utm_source=tokencost&amp;utm_medium=referral&amp;utm_campaign=toolkit" target="_blank" rel="noopener">Get the Kit — ${esc(config.toolkit.price)}</a>` : '<a class="btn btn-primary" href="#budget-sim">Preview alerts · sales opening soon</a>'}
      </div>

      <div class="panel" id="budget-sim">
        <div class="field-row" style="margin-bottom:10px;">
          <h2 style="margin:0;font-size:19px;" data-i18n="simTitle">Interactive Alert Simulator</h2>
          <span id="sim-status-badge" class="budget-sim-status warning">WARNING</span>
        </div>
        <div class="sim-validation-error" id="sim-validation-error" role="alert" hidden></div>
        <div class="two-col field">
          <div>
            <label for="sim-daily-spend" data-i18n="simDailySpend">Daily spend (USD)</label>
            <input id="sim-daily-spend" type="number" min="0" step="0.5" value="4.35">
          </div>
          <div>
            <label for="sim-daily-limit" data-i18n="simDailyLimit">Daily limit (USD)</label>
            <input id="sim-daily-limit" type="number" min="0.01" step="1" value="5">
          </div>
        </div>
        <div class="two-col field">
          <div>
            <label for="sim-month-spend" data-i18n="simMonthSpend">Monthly spend (USD)</label>
            <input id="sim-month-spend" type="number" min="0" step="5" value="68.4">
          </div>
          <div>
            <label for="sim-month-limit" data-i18n="simMonthLimit">Monthly limit (USD)</label>
            <input id="sim-month-limit" type="number" min="0.01" step="5" value="100">
          </div>
        </div>
        <pre class="code-block" id="sim-output">[AI API Budget Guard] Status: WARNING
Source: OpenRouter API (/api/v1/auth/key)
Daily:   $4.35 / $5.00 (87.0%)
Monthly: $68.40 / $100.00 (68.4%)
Alerts:
  - Daily spend $4.35 reached 87% of $5.00</pre>
        <p class="hint">Exit code <code>0</code> on OK/WARNING, <code>2</code> on AT_LIMIT/CRITICAL so CI workflows can trigger downstream actions.</p>
      </div>
    </div>
  </section>

  ${
    bp
      ? `<section class="section">
    <div class="toolkit-banner">
      <div>
        <h2>${esc(bp.name)} (${esc(bp.price)})</h2>
        <p>${esc(bp.subtitle)}</p><p>Example: $9 vs $25 per month costs an extra $192 per year. Add a verdict explaining when the upgrade is worth it.</p>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;">
        ${bp.status === 'live' ? `<a class="btn btn-primary" href="${esc(bp.checkoutUrl || 'https://gumroad.com/')}?utm_source=tokencost&amp;utm_medium=referral&amp;utm_campaign=toolkit" target="_blank" rel="noopener">Get Boilerplate — ${esc(bp.price)}</a>` : 'Sales opening soon'}
      </div>
    </div>
  </section>`
      : ''
  }
  ${config.workflows?.status === 'live' ? `
  <section class="section">
    <div class="toolkit-banner">
      <div>
        <h2>${esc(config.workflows.name)}</h2>
        <p>${esc(config.workflows.subtitle)}</p><p>Try the invoice example: 1M input tokens at $2/M and 500K output tokens at $6/M cost $5. A $5.20 invoice leaves $0.20 to investigate.</p>
      </div>
      <a class="btn btn-primary" href="${esc(config.workflows.checkoutUrl)}?utm_source=tokencost&amp;utm_medium=referral&amp;utm_campaign=toolkit" target="_blank" rel="noopener">Get 15 templates — ${esc(config.workflows.price)}</a>
    </div>
  </section>` : ''}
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

  await fs.rm(DIST, { recursive: true, force: true });
  await fs.mkdir(path.join(DIST, 'assets'), { recursive: true });
  await fs.mkdir(path.join(DIST, 'data'), { recursive: true });

  await fs.copyFile(path.join(ROOT, 'src', 'styles.css'), path.join(DIST, 'assets', 'styles.css'));
  await fs.copyFile(path.join(ROOT, 'src', 'app.js'), path.join(DIST, 'assets', 'app.js'));
  await fs.writeFile(path.join(DIST, '.nojekyll'), '', 'utf8');

  const cssBuf = await fs.readFile(path.join(ROOT, 'src', 'styles.css'));
  const jsBuf = await fs.readFile(path.join(ROOT, 'src', 'app.js'));
  config._cssHash = crypto.createHash('sha256').update(cssBuf).digest('hex').slice(0, 8);
  config._jsHash = crypto.createHash('sha256').update(jsBuf).digest('hex').slice(0, 8);

  const featuredModels = pickTopModels(data.models, MAX_MODEL_PAGES);
  const featuredIds = new Set(featuredModels.map((m) => m.id));
  for (const m of data.models) {
    m.hasPage = featuredIds.has(m.id);
  }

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

  await writeFileEnsured(path.join(DIST, 'index.html'), buildHomeHtml(config, basePath, data, featuredModels, comparisons));
  await writeFileEnsured(path.join(DIST, 'toolkit', 'index.html'), buildToolkitPageHtml(config, basePath));

  const rates = featuredModels.filter(m => m.inputPer1M > 0).slice(0, 10).map(m =>
    '<p>' + esc(m.displayName) + ' · $' + m.inputPer1M + '/M → <b data-rate="' + m.inputPer1M + '"></b></p>').join('');
  const spend = await fs.readFile(path.join(ROOT, 'src/spend.html'), 'utf8');
  const spendPage = wrapPage({
    config,
    basePath,
    title: 'AI API Budget Calculator | Monthly Spend Forecast & Daily Limit',
    description: 'Paste CSV costs to forecast monthly API spending, find your biggest project and calculate a daily budget. Free local calculator with JSON export.',
    canonicalPath: '/api-budget-calculator/',
    bodyHtml: spend.replaceAll('BASE', basePath).replace('TRIM', 'trimmer').replace('BUY', esc(config.toolkit.checkoutUrl)),
  });
  await writeFileEnsured(path.join(DIST, 'api-budget-calculator/index.html'), spendPage);
  await fs.copyFile(path.join(ROOT, 'src/spend.js'), path.join(DIST, 'assets/spend.js'));

  const trimmer = await fs.readFile(path.join(ROOT, 'src/trimmer.html'), 'utf8');
  await writeFileEnsured(path.join(DIST, 'trimmer/index.html'), trimmer.replace('<style>', `<link rel="stylesheet" href="${basePath}/assets/styles.css"><style>`).replace('RATES_HERE', () => rates));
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

  const urls = [
    '/',
    '/toolkit/',
    '/api-budget-calculator/',
    '/trimmer/',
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
    `Built dist/: 1 home, 1 budget calculator, 1 trimmer, 1 toolkit, ${featuredModels.length} model pages, ${comparisons.length} compare pages, ${urls.length} sitemap URLs.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
