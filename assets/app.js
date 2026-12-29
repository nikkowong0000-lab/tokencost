(function () {
  const cfg = window.__TOKENCOST__ || { basePath: '', defaultModelId: '' };
  const basePath = cfg.basePath || '';

  const CURRENCIES = {
    USD: { symbol: '$', rate: 1, decimals: 2 },
    TWD: { symbol: 'NT$', rate: 32.5, decimals: 0 },
    EUR: { symbol: '€', rate: 0.92, decimals: 2 },
    JPY: { symbol: '¥', rate: 152, decimals: 0 },
  };

  const I18N = {
    en: {
      heroTitle: 'AI API Cost Workbench',
      heroSub: 'Estimate monthly API spend across live LLMs — model multi-step agent loops, cache hits, and hybrid model routing with daily pricing.',
      navHome: 'Home',
      navCalc: 'Calculator',
      navChart: 'Chart',
      navPricing: 'Pricing',
      navCompare: 'Comparisons',
      navToolkit: 'Budget Kit',
      navMenu: 'Menu',
      btnDetails: 'Details',
      presetLabel: 'Presets:',
      presets: {
        'coding-agent': 'Coding Agent',
        'support-bot': 'Support Chatbot',
        'rag-qa': 'RAG Q&A',
        'batch-sum': 'Batch Summarizer',
        'personal': 'Personal Assistant',
      },
      modeSingle: 'Single Call',
      modeChat: 'Multi-Turn Chat',
      modeAgent: 'Agent Loop',
      modeExplain: {
        single: 'One prompt in, one response out — ideal for extraction, summarization, and classification.',
        chat: 'Each turn re-sends earlier messages, so input tokens grow quadratically across the conversation.',
        agent: 'Each tool step carries your base prompt plus cumulative tool outputs until the task finishes.',
      },
      labelProvider: 'Provider',
      labelModel: 'Primary model',
      labelQuickFilter: 'Filter models',
      labelOutTok: 'Output tokens / turn',
      labelTurns: 'Turns per conversation',
      labelSteps: 'Tool steps / task',
      labelStepAdd: 'Tokens added / step',
      labelCache: 'Prompt cache hit rate',
      labelSamplePrompt: 'Optional: paste sample prompt',
      btnTrim: 'Trim Whitespace',
      btnClear: 'Clear',
      btnAdvancedOpen: 'Advanced: Agent, Tokens & Cache',
      btnAdvancedClose: 'Hide advanced settings',
      btnTryApi: 'Try API',
      btnBreakdown: 'View breakdown',
      btnHideBreakdown: 'Hide breakdown',
      metricMonth: 'Monthly cost (30d)',
      metricYear: 'Annual cost (365d)',
      metricDay: 'Daily cost',
      unitSingle: 'Per request',
      unitChat: 'Per chat',
      unitAgent: 'Per task',
      reqsSingle: 'Daily requests',
      reqsChat: 'Chats / day',
      reqsAgent: 'Agent tasks / day',
      inSingle: 'Input tokens / request',
      inChat: 'Avg user tokens / turn',
      inAgent: 'Base prompt + tools tokens',
      btnShare: 'Copy Share Link',
      btnMd: 'Copy Markdown',
      btnCsv: 'Export CSV',
      savingsTitle: 'Switch & Save Alternatives',
      routerTitle: 'Hybrid Model Router',
      routerDesc: 'Split traffic between your primary model and a secondary model to compare combined monthly spend.',
      routerModel: 'Secondary model',
      routerPct: 'Traffic routed to secondary model',
      routerPrimary: 'Pure Primary',
      routerHybrid: 'Hybrid Split',
      routerSaved: 'Monthly Saved',
      routerExtra: 'Extra Cost / mo',
      routerDiff: 'Monthly Diff',
      chartTitle: 'Cross-Provider Cost at This Exact Workload',
      chartDesc: 'Click any bar to switch the active model',
      compTitle: 'Popular Head-to-Head Comparisons',
      dirTitle: 'Live LLM Pricing Directory',
      btnUse: 'Use',
      btnCalc: 'Calc',
      selected: 'Selected',
      cheaper: 'cheaper',
      pricier: 'pricier',
      proLabel: 'vs {p} Pro plan',
      maxLabel: 'vs {p} Max plan',
      apiSaves: 'API is {x}/mo below plan',
      planSaves: '+{x}/mo above personal plan',
      breakEvenNote: 'Reference only: $20/$200 plans are manual personal web subscriptions with rate limits and do not cover automated API volume.',
      allProviders: 'All providers',
      allTiers: 'All tiers',
      hintPromptContext: 'Prompt + context',
      hintGenerated: 'Generated completion',
      hint30DayMonth: '30-day month',
      hintLocalTokens: 'Counts English, code, and CJK tokens locally',
      cmpApiPricing: 'API Pricing',
      cmpSubtitle: 'side-by-side token rates and monthly workload cost.',
      cmpColMetric: 'Metric',
      cmpRowInput: 'Input price / 1M tokens',
      cmpRowOutput: 'Output price / 1M tokens',
      cmpRowBlended: 'Blended rate (3:1 in/out)',
      cmpRowCtx: 'Context window',
      cmpRow100k: '100,000 req/mo (3,333/day · 1,500 in / 500 out)',
      cmpRow1m: '1,000,000 req/mo (33,333/day · 1,500 in / 500 out)',
      cmpCalcTitle: 'Interactive Monthly Comparison',
      cmpCalcDesc: 'Single-call estimate — adjust your own token averages',
      btnApplyTop100k: 'Apply top 100K/mo scenario',
      cmpPerMonth30d: 'month (30d)',
      cmpRelatedTitle: 'Related Comparisons',
      cmpRelatedDesc: 'Explore other model matchups',
      simTitle: 'Interactive Alert Simulator',
      simDailySpend: 'Daily spend (USD)',
      simDailyLimit: 'Daily limit (USD)',
      simMonthSpend: 'Monthly spend (USD)',
      simMonthLimit: 'Monthly limit (USD)',
    },
    zh: {
      heroTitle: 'AI API 成本工作台',
      heroSub: '試算每月 API 費用 — 涵蓋多步 Agent 迴圈、快取折抵與混合模型分流，每日同步最新定價。',
      navHome: '首頁',
      navCalc: '計算機',
      navChart: '比價圖',
      navPricing: '模型總表',
      navCompare: '模型對決',
      navToolkit: '工具包',
      navMenu: '選單',
      btnDetails: '看明細',
      presetLabel: '場景預設：',
      presets: {
        'coding-agent': '寫程式 Agent',
        'support-bot': '客服機器人',
        'rag-qa': 'RAG 問答',
        'batch-sum': '批次摘要',
        'personal': '個人助理',
      },
      modeSingle: '單次呼叫',
      modeChat: '多輪對話',
      modeAgent: 'Agent 迴圈',
      modeExplain: {
        single: '一問一答、無歷史累積 — 適合摘要、分類與資料抽取。',
        chat: '每一輪會把前面的對話整包重送，輸入 Token 會隨輪數快速成長。',
        agent: '每次工具呼叫都會帶上基礎提示與前幾步輸出，最容易超出預算。',
      },
      labelProvider: '供應商',
      labelModel: '主模型',
      labelQuickFilter: '快速搜尋模型',
      labelOutTok: '每輪輸出 Tokens',
      labelTurns: '每段對話輪數',
      labelSteps: '每任務工具步數',
      labelStepAdd: '每步新增 Tokens',
      labelCache: 'Prompt Cache 命中率',
      labelSamplePrompt: '選填：貼上範例提示詞',
      btnTrim: '清除多餘空白',
      btnClear: '清空',
      btnAdvancedOpen: '進階設定：Agent、Token 與快取',
      btnAdvancedClose: '收合進階設定',
      btnTryApi: '去切換',
      btnBreakdown: '查看計算明細',
      btnHideBreakdown: '收合計算明細',
      metricMonth: '預估月費（30 天）',
      metricYear: '預估年費（365 天）',
      metricDay: '預估日費',
      unitSingle: '單次費用',
      unitChat: '單段對話',
      unitAgent: '單一任務',
      reqsSingle: '每日呼叫次數',
      reqsChat: '每日對話數',
      reqsAgent: '每日任務數',
      inSingle: '每次輸入 Tokens',
      inChat: '每輪提問 Tokens',
      inAgent: '基礎提示 + 工具 Tokens',
      btnShare: '複製分享網址',
      btnMd: '複製 Markdown',
      btnCsv: '匯出 CSV',
      savingsTitle: '同級更省錢替代方案',
      routerTitle: '混合分流試算（Hybrid Router）',
      routerDesc: '將部分流量分流給第二模型，比較混合後的每月總費用。',
      routerModel: '第二模型',
      routerPct: '分流到第二模型的比例',
      routerPrimary: '純主模型',
      routerHybrid: '混合分流',
      routerSaved: '每月現省',
      routerExtra: '每月多付',
      routerDiff: '月費差額',
      chartTitle: '同負載跨供應商即時比價',
      chartDesc: '點擊任一長條即可切換主模型',
      compTitle: '熱門模型價格對決',
      dirTitle: '即時 LLM 價格總表',
      btnUse: '套用',
      btnCalc: '試算',
      selected: '目前選擇',
      cheaper: '更省',
      pricier: '較貴',
      proLabel: '對比 {p} Pro 個人方案',
      maxLabel: '對比 {p} Max 個人方案',
      apiSaves: '比個人方案低 {x}/月',
      planSaves: '比個人方案高 {x}/月',
      breakEvenNote: '僅供月費差額參考：$20／$200 為個人網頁手動方案，有速率上限且不含 API 自動化呼叫。',
      allProviders: '全部供應商',
      allTiers: '全部等級',
      hintPromptContext: '提示詞＋上下文',
      hintGenerated: '模型輸出長度',
      hint30DayMonth: '每月以 30 天計算',
      hintLocalTokens: '在本機估算英文、程式碼與中日韓 Token',
      cmpApiPricing: 'API 定價比較',
      cmpSubtitle: '並列比較單價與每月實際負載費用。',
      cmpColMetric: '項目',
      cmpRowInput: '輸入單價 / 1M tokens',
      cmpRowOutput: '輸出單價 / 1M tokens',
      cmpRowBlended: '混合單價（輸入:輸出 3:1）',
      cmpRowCtx: '上下文上限',
      cmpRow100k: '每月 100,000 次（約 3,333 次/天 · 1,500 入 / 500 出）',
      cmpRow1m: '每月 1,000,000 次（約 33,333 次/天 · 1,500 入 / 500 出）',
      cmpCalcTitle: '互動式月費比較',
      cmpCalcDesc: '單次呼叫估算 — 可自由調整你的 Token 用量',
      btnApplyTop100k: '套用上方 10 萬次範例',
      cmpPerMonth30d: '每月（30 天）',
      cmpRelatedTitle: '相關模型對決',
      cmpRelatedDesc: '瀏覽其他模型比較',
      simTitle: '互動式預算警報模擬器',
      simDailySpend: '今日花費（USD）',
      simDailyLimit: '每日上限（USD）',
      simMonthSpend: '本月花費（USD）',
      simMonthLimit: '每月上限（USD）',
    },
  };

  const PRESETS = {
    'coding-agent': { mode: 'agent', inTok: 6000, outTok: 800, reqs: 40, turns: 6, steps: 8, stepAdd: 1200, cachePct: 75 },
    'support-bot': { mode: 'chat', inTok: 1200, outTok: 350, reqs: 1500, turns: 6, steps: 6, stepAdd: 800, cachePct: 60 },
    'rag-qa': { mode: 'single', inTok: 4500, outTok: 400, reqs: 2000, turns: 5, steps: 6, stepAdd: 800, cachePct: 40 },
    'batch-sum': { mode: 'single', inTok: 3000, outTok: 300, reqs: 5000, turns: 5, steps: 6, stepAdd: 800, cachePct: 0 },
    'personal': { mode: 'chat', inTok: 800, outTok: 400, reqs: 25, turns: 5, steps: 6, stepAdd: 800, cachePct: 50 },
  };

  const NOISY_RE = /(:free|:batch|:exacto|:extended|:tee|-tee$|-batch$|guard|embed|moderation|audio|image|vision-exp|-cyber$)/i;

  let currentCurrency = 'USD';
  let currentLang = 'en';
  const rerenderCallbacks = [];

  try {
    const savedCur = localStorage.getItem('tokencost-currency');
    if (savedCur && CURRENCIES[savedCur]) currentCurrency = savedCur;
    const savedLang = localStorage.getItem('tokencost-lang');
    if (savedLang && I18N[savedLang]) currentLang = savedLang;
    const urlParams = new URLSearchParams(window.location.search);
    const urlCur = urlParams.get('cur');
    if (urlCur && CURRENCIES[urlCur.toUpperCase()]) currentCurrency = urlCur.toUpperCase();
    const urlLang = urlParams.get('lang');
    if (urlLang && I18N[urlLang]) currentLang = urlLang;
  } catch {
    // ignore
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

  function buildProviderList(models) {
    const bySlug = new Map(models.map((m) => [m.provider, m.providerName]));
    const nameCounts = new Map();
    for (const name of bySlug.values()) {
      nameCounts.set(name, (nameCounts.get(name) || 0) + 1);
    }
    return [...bySlug.entries()]
      .map(([slug, name]) => ({
        slug,
        label: nameCounts.get(name) > 1 ? `${name} (${slug})` : name,
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }

  function t(key) {
    return (I18N[currentLang] && I18N[currentLang][key]) || I18N.en[key] || key;
  }

  function fmtMoney(usd, forceDecimals) {
    if (!Number.isFinite(usd) || usd === 0) return `${CURRENCIES[currentCurrency].symbol}0.00`;
    const cur = CURRENCIES[currentCurrency];
    const val = usd * cur.rate;
    const sym = cur.symbol;
    if (typeof forceDecimals === 'number') {
      return `${sym}${val.toLocaleString('en-US', { minimumFractionDigits: forceDecimals, maximumFractionDigits: forceDecimals })}`;
    }
    if (currentCurrency === 'USD' || currentCurrency === 'EUR') {
      if (val < 0.01) return `${sym}${val.toFixed(5)}`;
      if (val < 1) return `${sym}${val.toFixed(4)}`;
      return `${sym}${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
    if (val < 1) return `${sym}${val.toFixed(2)}`;
    return `${sym}${Math.round(val).toLocaleString('en-US')}`;
  }

  function fmtRate(usd) {
    if (!Number.isFinite(usd) || usd === 0) return currentLang === 'zh' ? '免費' : 'Free';
    const cur = CURRENCIES[currentCurrency];
    const val = usd * cur.rate;
    if (currentCurrency === 'USD' || currentCurrency === 'EUR') {
      if (val < 0.01) return `${cur.symbol}${val.toFixed(4)}`;
      if (val < 1) return `${cur.symbol}${val.toFixed(3)}`;
      return `${cur.symbol}${val.toFixed(2)}`;
    }
    if (val < 1) return `${cur.symbol}${val.toFixed(2)}`;
    return `${cur.symbol}${val.toFixed(val < 10 ? 1 : 0)}`;
  }

  function fmtCtx(tokens) {
    if (!tokens) return '—';
    if (tokens >= 1000000) return `${(tokens / 1000000).toFixed(tokens % 1000000 === 0 ? 0 : 1)}M`;
    return `${Math.round(tokens / 1000)}K`;
  }

  function fmtCompactTokens(n) {
    if (!Number.isFinite(n) || n <= 0) return '0';
    if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
    if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
    if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
    return String(Math.round(n));
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function estimateTokens(text) {
    if (!text) return 0;
    const trimmed = text.trim();
    if (!trimmed) return 0;
    const cjk = (trimmed.match(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g) || []).length;
    const rest = trimmed.length - cjk;
    return Math.max(1, Math.ceil(rest / 4 + cjk * 1.2));
  }

  function showToast(msg) {
    let el = document.getElementById('tokencost-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'tokencost-toast';
      el.className = 'toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => el.classList.remove('show'), 1800);
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // fall through to textarea fallback
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }

  function computeWorkloadTokens(state) {
    const inTok = Math.max(0, Number(state.inTok) || 0);
    const outTok = Math.max(0, Number(state.outTok) || 0);
    const reqs = Math.max(0, Number(state.reqs) || 0);
    const turns = Math.max(1, Math.round(Number(state.turns) || 1));
    const steps = Math.max(1, Math.round(Number(state.steps) || 1));
    const stepAdd = Math.max(0, Number(state.stepAdd) || 0);
    const cacheRatio = Math.min(0.95, Math.max(0, (Number(state.cachePct) || 0) / 100));

    const stepRows = [];
    if (state.mode === 'chat') {
      for (let k = 1; k <= turns; k++) {
        const totalIn = inTok + (k - 1) * (inTok + outTok);
        const repeatable = Math.max(0, totalIn - inTok);
        const cachedIn = repeatable * cacheRatio;
        stepRows.push({ step: k, totalIn, freshIn: totalIn - cachedIn, cachedIn, out: outTok });
      }
    } else if (state.mode === 'agent') {
      for (let k = 1; k <= steps; k++) {
        const totalIn = inTok + (k - 1) * (stepAdd + outTok);
        const repeatable = Math.max(0, totalIn - inTok);
        const cachedIn = repeatable * cacheRatio;
        stepRows.push({ step: k, totalIn, freshIn: totalIn - cachedIn, cachedIn, out: outTok });
      }
    } else {
      const cachedIn = inTok * cacheRatio;
      stepRows.push({ step: 1, totalIn: inTok, freshIn: inTok - cachedIn, cachedIn, out: outTok });
    }

    const freshInPerUnit = stepRows.reduce((sum, r) => sum + r.freshIn, 0);
    const cachedInPerUnit = stepRows.reduce((sum, r) => sum + r.cachedIn, 0);
    const outPerUnit = stepRows.reduce((sum, r) => sum + r.out, 0);
    const totalInPerUnit = freshInPerUnit + cachedInPerUnit;
    const peakInput = stepRows.reduce((mx, r) => Math.max(mx, r.totalIn), 0);

    return {
      freshInPerUnit,
      cachedInPerUnit,
      outPerUnit,
      totalInPerUnit,
      peakInput,
      actualCachedPct: totalInPerUnit > 0 ? (cachedInPerUnit / totalInPerUnit) * 100 : 0,
      stepRows,
      reqs,
      monthlyFreshIn: freshInPerUnit * reqs * 30,
      monthlyCachedIn: cachedInPerUnit * reqs * 30,
      monthlyOut: outPerUnit * reqs * 30,
    };
  }

  function calcCostForModel(model, tokens) {
    const hasCacheRate = model.cacheReadPer1M !== null && model.cacheReadPer1M !== undefined;
    const cacheRate = hasCacheRate ? model.cacheReadPer1M : model.inputPer1M;
    const freshInCostPerUnit = (tokens.freshInPerUnit / 1e6) * model.inputPer1M;
    const cachedInCostPerUnit = (tokens.cachedInPerUnit / 1e6) * cacheRate;
    const outCostPerUnit = (tokens.outPerUnit / 1e6) * model.outputPer1M;
    const perUnit = freshInCostPerUnit + cachedInCostPerUnit + outCostPerUnit;
    const noCachePerUnit = (tokens.totalInPerUnit / 1e6) * model.inputPer1M + outCostPerUnit;
    const daily = perUnit * tokens.reqs;
    return {
      cacheRate,
      hasSeparateCacheRate: hasCacheRate && model.cacheReadPer1M < model.inputPer1M,
      freshInCostMonthly: freshInCostPerUnit * tokens.reqs * 30,
      cachedInCostMonthly: cachedInCostPerUnit * tokens.reqs * 30,
      outCostMonthly: outCostPerUnit * tokens.reqs * 30,
      perUnit,
      daily,
      monthly: daily * 30,
      annual: daily * 365,
      cacheSavedMonthly: Math.max(0, (noCachePerUnit - perUnit) * tokens.reqs * 30),
    };
  }

  function renderComparisonTileCurrencies() {
    document.querySelectorAll('[data-blended-a][data-blended-b]').forEach((el) => {
      const a = Number(el.getAttribute('data-blended-a'));
      const b = Number(el.getAttribute('data-blended-b'));
      if (!Number.isFinite(a) || !Number.isFinite(b)) return;
      el.textContent = `${fmtRate(a)} vs ${fmtRate(b)} ${currentLang === 'zh' ? '混合 3:1 / 1M' : 'blended 3:1 / 1M'}`;
    });
    document.querySelectorAll('[data-usd]').forEach((el) => {
      const val = Number(el.getAttribute('data-usd'));
      if (Number.isFinite(val)) el.textContent = fmtMoney(val);
    });
    document.querySelectorAll('[data-rate-usd]').forEach((el) => {
      const val = Number(el.getAttribute('data-rate-usd'));
      if (Number.isFinite(val)) el.textContent = fmtRate(val);
    });
    const verdictEl = document.getElementById('compare-verdict');
    if (verdictEl) {
      const moA = Number(verdictEl.getAttribute('data-mo-a'));
      const moB = Number(verdictEl.getAttribute('data-mo-b'));
      const labelA = verdictEl.getAttribute('data-label-a') || '';
      const labelB = verdictEl.getAttribute('data-label-b') || '';
      const diff = Math.abs(moA - moB);
      if (diff < 0.01) {
        verdictEl.textContent =
          currentLang === 'zh'
            ? `${labelA} 與 ${labelB} 在每月 100,000 次（1,500 入 / 500 出）下費用相近。`
            : `${labelA} and ${labelB} cost roughly the same at 100,000 requests/month (1,500 in / 500 out).`;
      } else {
        const winner = moA < moB ? labelA : labelB;
        const loser = moA < moB ? labelB : labelA;
        const pctStr = formatSavingsPct(Math.min(moA, moB), Math.max(moA, moB));
        verdictEl.innerHTML =
          currentLang === 'zh'
            ? `<strong>${escapeHtml(winner)}</strong> 比 ${escapeHtml(loser)} <strong>便宜 ${pctStr}</strong> — 每月 100,000 次（1,500 入 / 500 出）可省 <strong>${fmtMoney(diff)}/月</strong>。`
            : `<strong>${escapeHtml(winner)}</strong> is <strong>${pctStr} cheaper</strong> than ${escapeHtml(loser)} — saving <strong>${fmtMoney(diff)}/month</strong> at 100,000 requests (1,500 in / 500 out tokens).`;
      }
    }
    const fxNote = document.getElementById('fx-note');
    if (fxNote) {
      if (currentCurrency === 'USD') {
        fxNote.hidden = true;
      } else {
        const cur = CURRENCIES[currentCurrency];
        const dateStr = cfg.updatedAt || '';
        fxNote.hidden = false;
        fxNote.textContent =
          currentLang === 'zh'
            ? `換算參考匯率：1 USD = ${cur.rate} ${currentCurrency}${dateStr ? ` · 價格更新 ${dateStr}` : ''}`
            : `FX reference: 1 USD = ${cur.rate} ${currentCurrency}${dateStr ? ` · Prices synced ${dateStr}` : ''}`;
      }
    }
  }

  function applyStaticTranslations() {
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });
    document.querySelectorAll('[data-preset]').forEach((chip) => {
      const key = chip.getAttribute('data-preset');
      if (I18N[currentLang].presets[key]) chip.textContent = I18N[currentLang].presets[key];
    });
    const langBtn = document.getElementById('lang-toggle');
    if (langBtn) langBtn.textContent = currentLang === 'en' ? '繁中' : 'EN';
  }

  function initHeaderControls() {
    const themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) {
      const syncLabel = () => {
        const dark = document.documentElement.getAttribute('data-theme') === 'dark';
        themeBtn.textContent = dark ? 'Light' : 'Dark';
        themeBtn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
      };
      themeBtn.addEventListener('click', () => {
        const dark = document.documentElement.getAttribute('data-theme') === 'dark';
        const next = dark ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        try {
          localStorage.setItem('tokencost-theme', next);
        } catch {
          // ignore
        }
        syncLabel();
      });
      syncLabel();
    }

    const curSelect = document.getElementById('currency-select');
    if (curSelect) {
      curSelect.value = currentCurrency;
      curSelect.addEventListener('change', () => {
        if (!CURRENCIES[curSelect.value]) return;
        currentCurrency = curSelect.value;
        try {
          localStorage.setItem('tokencost-currency', currentCurrency);
        } catch {
          // ignore
        }
        rerenderCallbacks.forEach((fn) => fn());
      });
    }

    const langBtn = document.getElementById('lang-toggle');
    if (langBtn) {
      langBtn.addEventListener('click', () => {
        currentLang = currentLang === 'en' ? 'zh' : 'en';
        try {
          localStorage.setItem('tokencost-lang', currentLang);
        } catch {
          // ignore
        }
        applyStaticTranslations();
        rerenderCallbacks.forEach((fn) => fn());
      });
    }

    const navToggle = document.getElementById('nav-toggle');
    const siteNav = document.getElementById('site-nav');
    if (navToggle && siteNav) {
      navToggle.addEventListener('click', () => {
        const open = siteNav.classList.toggle('open');
        navToggle.setAttribute('aria-expanded', String(open));
      });
      siteNav.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => {
          siteNav.classList.remove('open');
          navToggle.setAttribute('aria-expanded', 'false');
        });
      });
    }

    applyStaticTranslations();
    renderComparisonTileCurrencies();
    rerenderCallbacks.push(renderComparisonTileCurrencies);
  }

  function initKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const search = document.getElementById('table-search');
      if (search) {
        e.preventDefault();
        search.focus();
      }
    });
  }

  function initHomeCalculator(models) {
    const modelSelect = document.getElementById('calc-model');
    if (!modelSelect) return;

    const providerSelect = document.getElementById('calc-provider');
    const quickFilter = document.getElementById('calc-model-filter');
    const quickPicksEl = document.getElementById('model-quick-picks');
    const inputNum = document.getElementById('calc-input-tokens');
    const inputRange = document.getElementById('calc-input-range');
    const outputNum = document.getElementById('calc-output-tokens');
    const outputRange = document.getElementById('calc-output-range');
    const reqsNum = document.getElementById('calc-daily-reqs');
    const reqsRange = document.getElementById('calc-daily-range');
    const turnsNum = document.getElementById('calc-turns');
    const stepsNum = document.getElementById('calc-steps');
    const stepAddNum = document.getElementById('calc-step-add');
    const cacheRange = document.getElementById('calc-cache-pct');
    const cacheLabel = document.getElementById('cache-pct-label');
    const promptBox = document.getElementById('calc-sample-prompt');
    const promptEstimate = document.getElementById('prompt-token-estimate');
    const trimBtn = document.getElementById('btn-trim-prompt');
    const clearBtn = document.getElementById('btn-clear-prompt');
    const reqsLabel = document.getElementById('daily-reqs-label');
    const inputLabel = document.getElementById('input-tokens-label');
    const modeExplain = document.getElementById('mode-explainer');
    const modeChatFields = document.getElementById('mode-chat-fields');
    const modeAgentFields = document.getElementById('mode-agent-fields');

    const routerSelect = document.getElementById('router-budget-model');
    const routerPctRange = document.getElementById('router-pct');
    const routerPctLabel = document.getElementById('router-pct-label');
    const routerPrimaryEl = document.getElementById('router-primary-cost');
    const routerHybridEl = document.getElementById('router-hybrid-cost');
    const routerSavedEl = document.getElementById('router-saved-cost');
    const routerSavedLabel = document.getElementById('router-saved-label');
    const routerSavedCard = document.getElementById('router-saved-card');
    const mobileMonthEl = document.getElementById('mobile-out-month');
    const mobileDeltaEl = document.getElementById('mobile-router-delta');

    const outReq = document.getElementById('out-req');
    const outDay = document.getElementById('out-day');
    const outMonth = document.getElementById('out-month');
    const outYear = document.getElementById('out-year');
    const outUnitLabel = document.getElementById('out-unit-label');
    const outRateIn = document.getElementById('out-rate-in');
    const outRateOut = document.getElementById('out-rate-out');
    const outCtx = document.getElementById('out-ctx');
    const tokenVolEl = document.getElementById('token-volume-summary');
    const breakevenBox = document.getElementById('breakeven-box');
    const savingsList = document.getElementById('savings-list');
    const liveChart = document.getElementById('live-chart');

    const copyLinkBtn = document.getElementById('btn-copy-link');
    const copyMdBtn = document.getElementById('btn-copy-md');
    const exportCsvBtn = document.getElementById('btn-export-csv');
    const breakdownBtn = document.getElementById('btn-breakdown');
    const breakdownPanel = document.getElementById('breakdown-panel');
    const capacityWarning = document.getElementById('capacity-warning');
    const cacheInfoEl = document.getElementById('cache-info');
    const advBtn = document.getElementById('btn-toggle-advanced');
    const advPanel = document.getElementById('advanced-controls');
    const guardCtaEl = document.getElementById('contextual-guard-cta');

    function setAdvancedOpen(open) {
      if (!advPanel || !advBtn) return;
      advPanel.hidden = !open;
      advBtn.setAttribute('aria-expanded', String(open));
      advBtn.textContent = open ? t('btnAdvancedClose') : t('btnAdvancedOpen');
    }

    const state = {
      mode: 'single',
      preset: '',
      modelId: cfg.defaultModelId || models[0].id,
      inTok: 1500,
      outTok: 500,
      reqs: 1000,
      turns: 6,
      steps: 8,
      stepAdd: 1200,
      cachePct: 0,
      routerModelId: '',
      routerPct: 75,
      chartScale: 'linear',
    };

    const params = new URLSearchParams(window.location.search);
    if (params.get('mode') && ['single', 'chat', 'agent'].includes(params.get('mode'))) {
      state.mode = params.get('mode');
    }
    if (params.get('m') && models.some((m) => m.id === params.get('m'))) {
      state.modelId = params.get('m');
    }
    ['inTok', 'outTok', 'reqs', 'turns', 'steps', 'stepAdd', 'cachePct', 'routerPct'].forEach((key) => {
      const val = params.get(key);
      if (val !== null && Number.isFinite(Number(val)) && Number(val) >= 0) {
        state[key] = Number(val);
      }
    });
    if (params.get('rm') && models.some((m) => m.id === params.get('rm'))) {
      state.routerModelId = params.get('rm');
    }

    const hasAdvancedUrlParams =
      state.mode !== 'single' ||
      state.cachePct > 0 ||
      state.inTok !== 1500 ||
      state.outTok !== 500 ||
      params.has('steps') ||
      params.has('turns');
    if (hasAdvancedUrlParams) {
      setAdvancedOpen(true);
    }
    if (advBtn && advPanel) {
      advBtn.addEventListener('click', () => setAdvancedOpen(advPanel.hidden));
    }

    if (!state.routerModelId) {
      const budgetCandidates = models.filter(
        (m) => m.blendedPer1M > 0 && m.blendedPer1M < 0.6 && !NOISY_RE.test(m.id)
      );
      state.routerModelId = (budgetCandidates[0] || models[models.length - 1]).id;
    }

    function populateModelOptions(filterProvider, preserveId, queryText) {
      const q = (queryText || '').trim().toLowerCase();
      let list = models.filter((m) => {
        if (filterProvider && m.provider !== filterProvider) return false;
        if (q && !`${m.id} ${m.name} ${m.providerName}`.toLowerCase().includes(q)) return false;
        return true;
      });
      if (!list.length) list = models.slice(0, 5);
      modelSelect.innerHTML = list
        .map(
          (m) =>
            `<option value="${escapeHtml(m.id)}">${escapeHtml(m.providerName)}: ${escapeHtml(m.displayName)} (In ${fmtRate(m.inputPer1M)} / Out ${fmtRate(m.outputPer1M)} per 1M)</option>`
        )
        .join('');
      const target = list.find((m) => m.id === preserveId) || list[0];
      if (target) {
        modelSelect.value = target.id;
        state.modelId = target.id;
      }
    }

    function selectModel(id, notify) {
      const target = models.find((m) => m.id === id);
      if (!target) return;
      state.modelId = target.id;
      if (providerSelect) providerSelect.value = '';
      if (quickFilter) quickFilter.value = '';
      populateModelOptions('', target.id, '');
      render();
      if (notify) showToast(`${target.providerName}: ${target.displayName}`);
    }

    window.__TOKENCOST_SELECT_MODEL__ = (id) => {
      selectModel(id, true);
      const calcEl = document.getElementById('calculator');
      if (calcEl) calcEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const providers = buildProviderList(models);

    function renderProviderOptions() {
      if (!providerSelect) return;
      const cur = providerSelect.value;
      providerSelect.innerHTML =
        `<option value="">${escapeHtml(t('allProviders'))}</option>` +
        providers.map((p) => `<option value="${escapeHtml(p.slug)}">${escapeHtml(p.label)}</option>`).join('');
      providerSelect.value = cur;
    }

    // Build quick-pick pills (1 leading clean model per top 6 labs)
    const quickProviders = ['openai', 'anthropic', 'google', 'deepseek', 'x-ai', 'qwen'];
    const quickModels = [];
    for (const p of quickProviders) {
      const found =
        models.find((m) => m.provider === p && m.hasPage && m.blendedPer1M > 0 && !NOISY_RE.test(m.id)) ||
        models.find((m) => m.provider === p && m.blendedPer1M > 0);
      if (found) quickModels.push(found);
    }

    function renderQuickPicks() {
      if (!quickPicksEl) return;
      quickPicksEl.innerHTML = quickModels
        .map(
          (m) =>
            `<button type="button" class="quick-pick${m.id === state.modelId ? ' active' : ''}" data-quick-id="${escapeHtml(m.id)}">${escapeHtml(m.providerName)}</button>`
        )
        .join('');
      quickPicksEl.querySelectorAll('[data-quick-id]').forEach((btn) => {
        btn.addEventListener('click', () => selectModel(btn.getAttribute('data-quick-id'), false));
      });
    }

    function populateRouterOptions() {
      if (!routerSelect) return;
      const routerPool = [...models]
        .filter((m) => m.blendedPer1M > 0 && m.blendedPer1M < 2.5 && !NOISY_RE.test(m.id))
        .sort((a, b) => a.blendedPer1M - b.blendedPer1M)
        .slice(0, 60);
      if (!routerPool.some((m) => m.id === state.routerModelId)) {
        const cur = models.find((m) => m.id === state.routerModelId);
        if (cur) routerPool.unshift(cur);
      }
      routerSelect.innerHTML = routerPool
        .map(
          (m) =>
            `<option value="${escapeHtml(m.id)}">${escapeHtml(m.providerName)}: ${escapeHtml(m.displayName)} (In ${fmtRate(m.inputPer1M)} / Out ${fmtRate(m.outputPer1M)} per 1M)</option>`
        )
        .join('');
      routerSelect.value = state.routerModelId;
    }

    renderProviderOptions();
    populateModelOptions('', state.modelId, '');
    populateRouterOptions();

    function syncInputsFromState() {
      if (inputNum) inputNum.value = state.inTok;
      if (inputRange) inputRange.value = Math.min(Number(inputRange.max), state.inTok);
      if (outputNum) outputNum.value = state.outTok;
      if (outputRange) outputRange.value = Math.min(Number(outputRange.max), state.outTok);
      if (reqsNum) reqsNum.value = state.reqs;
      if (reqsRange) reqsRange.value = Math.min(Number(reqsRange.max), state.reqs);
      if (turnsNum) turnsNum.value = state.turns;
      if (stepsNum) stepsNum.value = state.steps;
      if (stepAddNum) stepAddNum.value = state.stepAdd;
      if (cacheRange) cacheRange.value = state.cachePct;
      if (cacheLabel) cacheLabel.textContent = `${state.cachePct}%`;
      if (routerPctRange) routerPctRange.value = state.routerPct;
      if (routerPctLabel) routerPctLabel.textContent = `${state.routerPct}%`;

      document.querySelectorAll('[data-mode]').forEach((tab) => {
        const active = tab.getAttribute('data-mode') === state.mode;
        tab.classList.toggle('active', active);
        tab.setAttribute('aria-selected', String(active));
      });
      document.querySelectorAll('[data-preset]').forEach((chip) => {
        chip.classList.toggle('active', chip.getAttribute('data-preset') === state.preset);
      });

      if (modeChatFields) modeChatFields.hidden = state.mode !== 'chat';
      if (modeAgentFields) modeAgentFields.hidden = state.mode !== 'agent';
      if (modeExplain) modeExplain.textContent = t('modeExplain')[state.mode];
      if (reqsLabel) {
        reqsLabel.textContent =
          state.mode === 'chat' ? t('reqsChat') : state.mode === 'agent' ? t('reqsAgent') : t('reqsSingle');
      }
      if (inputLabel) {
        inputLabel.textContent =
          state.mode === 'agent' ? t('inAgent') : state.mode === 'chat' ? t('inChat') : t('inSingle');
      }
      if (outUnitLabel) {
        outUnitLabel.textContent =
          state.mode === 'chat' ? t('unitChat') : state.mode === 'agent' ? t('unitAgent') : t('unitSingle');
      }
    }

    let urlTimer = null;
    function scheduleSyncUrl() {
      clearTimeout(urlTimer);
      urlTimer = setTimeout(() => {
        const q = new URLSearchParams();
        q.set('m', state.modelId);
        q.set('mode', state.mode);
        q.set('inTok', String(state.inTok));
        q.set('outTok', String(state.outTok));
        q.set('reqs', String(state.reqs));
        if (state.mode === 'chat') q.set('turns', String(state.turns));
        if (state.mode === 'agent') {
          q.set('steps', String(state.steps));
          q.set('stepAdd', String(state.stepAdd));
        }
        if (state.cachePct > 0) q.set('cachePct', String(state.cachePct));
        q.set('rm', state.routerModelId);
        q.set('routerPct', String(state.routerPct));
        q.set('lang', currentLang);
        q.set('cur', currentCurrency);
        try {
          localStorage.setItem(
            'tokencost-last-state',
            JSON.stringify({
              mode: state.mode,
              inTok: state.inTok,
              outTok: state.outTok,
              reqs: state.reqs,
              turns: state.turns,
              steps: state.steps,
              stepAdd: state.stepAdd,
              cachePct: state.cachePct,
              modelId: state.modelId,
              routerModelId: state.routerModelId,
              routerPct: state.routerPct,
              query: q.toString(),
            })
          );
          window.history.replaceState(null, '', `${window.location.pathname}?${q.toString()}${window.location.hash}`);
        } catch {
          // ignore
        }
      }, 250);
    }

    let lastSnapshot = null;

    function getChartModels(selectedModel) {
      const majorProviders = ['openai', 'anthropic', 'google', 'deepseek', 'x-ai', 'meta-llama', 'mistralai', 'qwen'];
      const picked = [selectedModel];
      const usedProviders = new Set([selectedModel.provider]);
      for (const p of majorProviders) {
        if (usedProviders.has(p)) continue;
        const cand =
          models.find((m) => m.provider === p && m.hasPage && m.blendedPer1M > 0) ||
          models.find((m) => m.provider === p && m.blendedPer1M > 0);
        if (cand) {
          picked.push(cand);
          usedProviders.add(p);
        }
      }
      return picked.slice(0, 8);
    }

    function updatePromptCounter() {
      if (!promptBox || !promptEstimate) return;
      const raw = promptBox.value;
      const chars = raw.length;
      const words = raw.trim() ? raw.trim().split(/\s+/).length : 0;
      const est = estimateTokens(raw);
      promptEstimate.textContent =
        est > 0
          ? `${chars} chars · ${words} words · ~${est.toLocaleString('en-US')} tokens`
          : currentLang === 'zh'
            ? '貼上文字自動估算 Input Tokens'
            : 'Paste text to auto-fill input tokens';
    }

    function render() {
      renderProviderOptions();
      renderQuickPicks();
      syncInputsFromState();

      const model = models.find((m) => m.id === state.modelId) || models[0];
      const budgetModel = models.find((m) => m.id === state.routerModelId) || models[models.length - 1];
      const tokens = computeWorkloadTokens(state);
      const cost = calcCostForModel(model, tokens);
      const budgetCost = calcCostForModel(budgetModel, tokens);

      if (outReq) outReq.textContent = fmtMoney(cost.perUnit);
      if (outDay) outDay.textContent = fmtMoney(cost.daily);
      if (outMonth) outMonth.textContent = fmtMoney(cost.monthly);
      if (outYear) outYear.textContent = fmtMoney(cost.annual, 0);
      if (outRateIn) outRateIn.textContent = fmtRate(model.inputPer1M);
      if (outRateOut) outRateOut.textContent = fmtRate(model.outputPer1M);
      if (outCtx) outCtx.textContent = fmtCtx(model.contextLength);

      // 1. Capacity Warning (Context limit & Max output)
      const overflowRow = model.contextLength > 0 ? tokens.stepRows.find((r) => r.totalIn > model.contextLength) : null;
      const outputOverflow = model.maxOutput > 0 && state.outTok > model.maxOutput;
      if (capacityWarning) {
        const msgs = [];
        if (overflowRow) {
          msgs.push(
            currentLang === 'zh'
              ? `容量超限警告：第 ${overflowRow.step} 步（共 ${tokens.stepRows.length} 步）起超出上限 — 峰值輸入 ${fmtCompactTokens(tokens.peakInput)} 超過模型 ${fmtCtx(model.contextLength)} 上限（估算假設保留完整歷史、未做摘要截斷）。`
              : `Context limit exceeded from step ${overflowRow.step} of ${tokens.stepRows.length}: peak input ${fmtCompactTokens(tokens.peakInput)} exceeds ${fmtCtx(model.contextLength)} limit (estimate assumes full uncompacted history).`
          );
        }
        if (outputOverflow) {
          msgs.push(
            currentLang === 'zh'
              ? `單步輸出 ${fmtCompactTokens(state.outTok)} 超過模型輸出上限 ${fmtCtx(model.maxOutput)}。`
              : `Output per step (${fmtCompactTokens(state.outTok)}) exceeds max output limit (${fmtCtx(model.maxOutput)}).`
          );
        }
        if (msgs.length) {
          capacityWarning.hidden = false;
          capacityWarning.textContent = msgs.join(' ');
        } else {
          capacityWarning.hidden = true;
          capacityWarning.textContent = '';
        }
      }

      // 2. Cache Mechanics & Effective Share
      if (cacheInfoEl) {
        const isSingleTurnMultiMode = (state.mode === 'agent' || state.mode === 'chat') && tokens.stepRows.length <= 1;
        if (isSingleTurnMultiMode) {
          cacheInfoEl.textContent =
            currentLang === 'zh'
              ? `單步／單輪無可重用歷史，實際快取占比：0.0% · 快取單價：${fmtRate(cost.cacheRate)}/1M`
              : `Single step/turn has no reusable history. Actual cached input: 0.0% · Cache-read rate: ${fmtRate(cost.cacheRate)}/1M`;
        } else {
          const scopeText =
            currentLang === 'zh'
              ? state.mode === 'single'
                ? '單次提示詞前綴'
                : '第 2 步起之歷史前綴'
              : state.mode === 'single'
                ? 'prompt prefix'
                : 'repeated history on steps 2–N';
          const noDiscountNote = cost.hasSeparateCacheRate
            ? ''
            : currentLang === 'zh'
              ? '（此模型無獨立快取折扣）'
              : ' (no separate cache discount for this model)';
          cacheInfoEl.textContent =
            currentLang === 'zh'
              ? `快取僅套用於${scopeText}。實際快取占比：${tokens.actualCachedPct.toFixed(1)}% · 快取單價：${fmtRate(cost.cacheRate)}/1M${noDiscountNote}`
              : `Applies to ${scopeText}. Actual cached input: ${tokens.actualCachedPct.toFixed(1)}% · Cache-read rate: ${fmtRate(cost.cacheRate)}/1M${noDiscountNote}`;
        }
      }

      // 6. Expandable Calculation Breakdown
      if (breakdownPanel) {
        const total = tokens.stepRows.length;
        let displayRows = tokens.stepRows;
        let showEllipsisAfter = -1;
        let showOverflowRow = null;
        if (total > 12) {
          displayRows = tokens.stepRows.slice(0, 5);
          showEllipsisAfter = 5;
          if (overflowRow && overflowRow.step > 5 && overflowRow.step <= total - 3) {
            showOverflowRow = overflowRow;
          }
          displayRows = [...displayRows, ...tokens.stepRows.slice(total - 3)];
        }
        const renderStepRow = (r) => {
          const stepCost =
            (r.freshIn / 1e6) * model.inputPer1M +
            (r.cachedIn / 1e6) * cost.cacheRate +
            (r.out / 1e6) * model.outputPer1M;
          const isOver = model.contextLength > 0 && r.totalIn > model.contextLength;
          return `<tr class="${isOver ? 'row-over' : ''}">
            <td class="num">${r.step}</td>
            <td class="num">${fmtCompactTokens(r.freshIn)}</td>
            <td class="num">${fmtCompactTokens(r.cachedIn)}</td>
            <td class="num">${fmtCompactTokens(r.out)}</td>
            <td class="num">${fmtMoney(stepCost)}</td>
            <td>${isOver ? `<span class="status-over">${currentLang === 'zh' ? '超限' : 'OVER'}</span>` : `<span class="status-ok">OK</span>`}</td>
          </tr>`;
        };
        const rowHtmlParts = [];
        displayRows.forEach((r, idx) => {
          rowHtmlParts.push(renderStepRow(r));
          if (showEllipsisAfter !== -1 && idx === showEllipsisAfter - 1) {
            rowHtmlParts.push(`<tr><td colspan="6" style="text-align:center;color:var(--ink-soft);">...</td></tr>`);
            if (showOverflowRow) {
              rowHtmlParts.push(renderStepRow(showOverflowRow));
              rowHtmlParts.push(`<tr><td colspan="6" style="text-align:center;color:var(--ink-soft);">...</td></tr>`);
            }
          }
        });
        breakdownPanel.innerHTML =
          `<div class="breakdown-summary">` +
            `<div class="breakdown-stat"><span>${currentLang === 'zh' ? '輸入費用（30 天）' : 'Fresh input (30d)'}</span><strong>${fmtMoney(cost.freshInCostMonthly)}</strong></div>` +
            `<div class="breakdown-stat"><span>${currentLang === 'zh' ? '快取費用（30 天）' : 'Cached input (30d)'}</span><strong>${fmtMoney(cost.cachedInCostMonthly)}</strong></div>` +
            `<div class="breakdown-stat"><span>${currentLang === 'zh' ? '輸出費用（30 天）' : 'Output (30d)'}</span><strong>${fmtMoney(cost.outCostMonthly)}</strong></div>` +
            `<div class="breakdown-stat"><span>${currentLang === 'zh' ? '月費合計（30 天）' : 'Total (30d)'}</span><strong>${fmtMoney(cost.monthly)}</strong></div>` +
          `</div>` +
          `<div class="breakdown-table-wrap"><table class="breakdown-table">` +
            `<thead><tr><th class="num">${currentLang === 'zh' ? '步數' : 'Step'}</th><th class="num">${currentLang === 'zh' ? '輸入' : 'Fresh In'}</th><th class="num">${currentLang === 'zh' ? '快取' : 'Cached'}</th><th class="num">${currentLang === 'zh' ? '輸出' : 'Out'}</th><th class="num">${currentLang === 'zh' ? '單次費用' : 'Cost / task'}</th><th>${currentLang === 'zh' ? '容量' : 'Status'}</th></tr></thead>` +
            `<tbody>${rowHtmlParts.join('')}</tbody>` +
          `</table></div>`;
      }

      if (tokenVolEl) {
        const cachePart =
          cost.cacheSavedMonthly > 0.001
            ? `<strong>${currentLang === 'zh' ? `快取省 ${fmtMoney(cost.cacheSavedMonthly)}/月` : `Cache saves ${fmtMoney(cost.cacheSavedMonthly)}/mo`}</strong>`
            : `<span>${currentLang === 'zh' ? '每月總量' : 'Monthly volume'}</span>`;
        tokenVolEl.innerHTML =
          currentLang === 'zh'
            ? `<span>一般輸入 ${fmtCompactTokens(tokens.monthlyFreshIn)} · 快取輸入 ${fmtCompactTokens(tokens.monthlyCachedIn)} · 輸出 ${fmtCompactTokens(tokens.monthlyOut)}</span>${cachePart}`
            : `<span>${fmtCompactTokens(tokens.monthlyFreshIn)} fresh in · ${fmtCompactTokens(tokens.monthlyCachedIn)} cached · ${fmtCompactTokens(tokens.monthlyOut)} out</span>${cachePart}`;
      }

      if (guardCtaEl) {
        if (cfg.toolkit && cost.monthly >= 50) {
          guardCtaEl.hidden = false;
          const tk = cfg.toolkit;
          const msg =
            currentLang === 'zh'
              ? `每月預估花費 ${fmtMoney(cost.monthly)}？用 <strong>${escapeHtml(tk.name)}（${escapeHtml(tk.price)}）</strong> 定期檢查支出並接收警報。`
              : `Spending ${fmtMoney(cost.monthly)}/mo? Schedule spend alerts with <strong>${escapeHtml(tk.name)} (${escapeHtml(tk.price)})</strong>.`;
          const ctaText = currentLang === 'zh' ? (tk.live ? '立即購買' : '查看防災工具包') : (tk.live ? 'Get Budget Guard' : 'See Budget Guard');
          const demoText = currentLang === "zh" ? "免費試算削減成本" : "Try a free budget scenario";
          guardCtaEl.innerHTML = `<span>${msg}</span><a href="${basePath}/api-budget-calculator/">${demoText}</a><a class="btn btn-primary btn-sm" href="${escapeHtml(tk.url)}"${tk.live ? ' target="_blank" rel="noopener"' : ''}>${ctaText}</a>`;
        } else {
          guardCtaEl.hidden = true;
          guardCtaEl.innerHTML = '';
        }
      }

      if (breakevenBox) {
        const diff20 = cost.monthly - 20;
        const diff200 = cost.monthly - 200;
        const p20 = fmtMoney(20, 0);
        const p200 = fmtMoney(200, 0);
        const row20 =
          diff20 <= 0
            ? `<span class="breakeven-win">${t('apiSaves').replace('{x}', fmtMoney(Math.abs(diff20)))}</span>`
            : `<span class="breakeven-over">${t('planSaves').replace('{x}', fmtMoney(diff20))}</span>`;
        const row200 =
          diff200 <= 0
            ? `<span class="breakeven-win">${t('apiSaves').replace('{x}', fmtMoney(Math.abs(diff200)))}</span>`
            : `<span class="breakeven-over">${t('planSaves').replace('{x}', fmtMoney(diff200))}</span>`;
        breakevenBox.innerHTML =
          `<div class="breakeven-row"><span>${t('proLabel').replace('{p}', p20)}</span><strong>${row20}</strong></div>` +
          `<div class="breakeven-row"><span>${t('maxLabel').replace('{p}', p200)}</span><strong>${row200}</strong></div>` +
          `<div class="breakeven-note">${escapeHtml(t('breakEvenNote'))}</div>`;
      }

      const routeRatio = Math.min(0.95, Math.max(0, state.routerPct / 100));
      const hybridMonthly = cost.monthly * (1 - routeRatio) + budgetCost.monthly * routeRatio;
      const hybridDelta = hybridMonthly - cost.monthly;
      const hybridAbsPct =
        hybridDelta > 0.0001 && cost.monthly > 0
          ? `${Math.round((hybridDelta / cost.monthly) * 100)}%`
          : hybridDelta < -0.0001 && cost.monthly > 0
            ? formatSavingsPct(hybridMonthly, cost.monthly)
            : '0%';
      const hybridSavedPct = cost.monthly > 0 ? Math.round(((cost.monthly - hybridMonthly) / cost.monthly) * 100) : 0;
      const hybridSaved = cost.monthly - hybridMonthly;

      if (routerPrimaryEl) routerPrimaryEl.textContent = fmtMoney(cost.monthly);
      if (routerHybridEl) routerHybridEl.textContent = fmtMoney(hybridMonthly);

      let routerLabelText = t('routerDiff');
      let routerValueText = `${fmtMoney(0)} (0%)`;
      let routerCardClass = 'router-metric';
      let mobileDeltaClass = 'mobile-sticky-delta';
      let mobileDeltaText = '';

      if (hybridDelta > 0.0001) {
        routerLabelText = t('routerExtra');
        routerValueText = `+${fmtMoney(hybridDelta)} (+${hybridAbsPct})`;
        routerCardClass = 'router-metric warn';
        mobileDeltaClass = 'mobile-sticky-delta warn';
        mobileDeltaText = `${currentLang === 'zh' ? '分流多付' : 'Split'} +${fmtMoney(hybridDelta)}`;
      } else if (hybridDelta < -0.0001) {
        routerLabelText = t('routerSaved');
        routerValueText = `${fmtMoney(Math.abs(hybridDelta))} (-${hybridAbsPct})`;
        routerCardClass = 'router-metric accent';
        mobileDeltaClass = 'mobile-sticky-delta accent';
        mobileDeltaText = `${currentLang === 'zh' ? '分流省' : 'Split'} -${fmtMoney(Math.abs(hybridDelta))}`;
      }

      if (routerSavedLabel) routerSavedLabel.textContent = routerLabelText;
      if (routerSavedEl) routerSavedEl.textContent = routerValueText;
      if (routerSavedCard) routerSavedCard.className = routerCardClass;
      if (mobileMonthEl) mobileMonthEl.textContent = fmtMoney(cost.monthly);
      if (mobileDeltaEl) {
        mobileDeltaEl.textContent = mobileDeltaText;
        mobileDeltaEl.className = mobileDeltaClass;
      }

      const alts = models
        .filter(
          (m) =>
            m.id !== model.id &&
            m.provider !== model.provider &&
            m.contextLength >= Math.min(model.contextLength, 128000) &&
            !NOISY_RE.test(m.id)
        )
        .map((m) => ({ model: m, cost: calcCostForModel(m, tokens) }))
        .filter((x) => x.cost.monthly < cost.monthly * 0.92 && x.cost.monthly > 0)
        .sort((a, b) => b.model.blendedPer1M - a.model.blendedPer1M)
        .slice(0, 3);

      if (savingsList) {
        if (state.reqs <= 0) {
          const title = currentLang === 'zh' ? '目前用量為零' : 'Current usage is zero';
          const sub =
            currentLang === 'zh'
              ? `單次任務成本仍為 ${fmtMoney(cost.perUnit)}；調高每日次數即可比較月省金額。`
              : `Per-unit cost is still ${fmtMoney(cost.perUnit)}. Increase daily volume to compare monthly savings.`;
          savingsList.innerHTML = `<div class="savings-item"><div><strong>${title}</strong><span class="savings-sub">${sub}</span></div></div>`;
        } else if (model.inputPer1M === 0 && model.outputPer1M === 0) {
          savingsList.innerHTML =
            `<div class="savings-item"><div><strong>${currentLang === 'zh' ? '此模型免費' : 'Already free'}</strong><span class="savings-sub">${currentLang === 'zh' ? '無更低價替代方案。' : 'No lower-cost alternative available.'}</span></div></div>`;
        } else if (!alts.length) {
          savingsList.innerHTML =
            '<div class="savings-item"><div><strong>Lowest tier selected</strong><span class="savings-sub">Already among the cheapest paid options.</span></div></div>';
        } else {
          savingsList.innerHTML = alts
            .map(({ model: alt, cost: altCost }) => {
              const saved = cost.monthly - altCost.monthly;
              const pctStr = formatSavingsPct(altCost.monthly, cost.monthly);
              const affLink = cfg.primaryAffiliate
                ? `<a class="btn btn-sm" href="${escapeHtml(cfg.primaryAffiliate.url)}" target="_blank" rel="noopener sponsored">${escapeHtml(t('btnTryApi'))}</a>`
                : '';
              return `<div class="savings-item">
                <div>
                  <strong>${escapeHtml(formatModelLabel(alt.providerName, alt.displayName))}</strong>
                  <span class="savings-sub">${fmtMoney(altCost.monthly)}/mo · ${fmtCtx(alt.contextLength)} ctx</span>
                </div>
                <div class="savings-actions">
                  <span class="savings-badge">-${pctStr} (${fmtMoney(saved)})</span>
                  <button type="button" class="btn btn-sm" data-use-alt="${escapeHtml(alt.id)}">${escapeHtml(t('btnUse'))}</button>
                  ${affLink}
                </div>
              </div>`;
            })
            .join('');
          savingsList.querySelectorAll('[data-use-alt]').forEach((btn) => {
            btn.addEventListener('click', () => selectModel(btn.getAttribute('data-use-alt'), true));
          });
        }
      }

      if (liveChart) {
        const chartData = getChartModels(model)
          .map((m) => ({ model: m, monthly: calcCostForModel(m, tokens).monthly }))
          .sort((a, b) => a.monthly - b.monthly);
        const maxVal = Math.max(0.01, ...chartData.map((d) => d.monthly));
        const maxLog = Math.log10(maxVal * 100 + 1);

        liveChart.innerHTML = chartData
          .map(({ model: m, monthly }) => {
            const scale =
              state.chartScale === 'log'
                ? Math.max(0.03, Math.log10(monthly * 100 + 1) / Math.max(0.01, maxLog))
                : Math.max(0.02, monthly / maxVal);
            const selected = m.id === model.id;
            let multText = t('selected');
            if (!selected && cost.monthly > 0 && monthly > 0) {
              if (monthly < cost.monthly) {
                multText = `${(cost.monthly / monthly).toFixed(1)}x ${t('cheaper')}`;
              } else {
                multText = `${(monthly / cost.monthly).toFixed(1)}x ${t('pricier')}`;
              }
            } else if (!selected) {
              multText = '—';
            }
            return `<button type="button" class="chart-row${selected ? ' selected' : ''}" data-pick-model="${escapeHtml(m.id)}">
              <span class="chart-label">${escapeHtml(m.displayName)}<small>${escapeHtml(m.providerName)}</small></span>
              <span class="chart-track"><span class="chart-fill" style="display:block;transform:scaleX(${scale.toFixed(4)})"></span></span>
              <span class="chart-meta">
                <span class="chart-val">${fmtMoney(monthly)}${currentLang === 'zh' ? '/月' : '/mo'}</span>
                <span class="chart-mult">${escapeHtml(multText)}</span>
              </span>
            </button>`;
          })
          .join('');

        liveChart.querySelectorAll('[data-pick-model]').forEach((btn) => {
          btn.addEventListener('click', () => selectModel(btn.getAttribute('data-pick-model'), true));
        });
      }

      document.querySelectorAll('[data-chart-scale]').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-chart-scale') === state.chartScale);
      });

      lastSnapshot = { model, budgetModel, cost, hybridMonthly, hybridSaved, hybridSavedPct, alts, tokens };
      scheduleSyncUrl();
    }

    document.querySelectorAll('[data-mode]').forEach((tab) => {
      tab.addEventListener('click', () => {
        state.mode = tab.getAttribute('data-mode');
        state.preset = '';
        render();
      });
    });

    document.querySelectorAll('[data-preset]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const key = chip.getAttribute('data-preset');
        const p = PRESETS[key];
        if (!p) return;
        state.preset = key;
        state.mode = p.mode;
        state.inTok = p.inTok;
        state.outTok = p.outTok;
        state.reqs = p.reqs;
        state.turns = p.turns;
        state.steps = p.steps;
        state.stepAdd = p.stepAdd;
        state.cachePct = p.cachePct;
        setAdvancedOpen(true);
        render();
        showToast(I18N[currentLang].presets[key] || key);
      });
    });

    document.querySelectorAll('[data-chart-scale]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.chartScale = btn.getAttribute('data-chart-scale') || 'linear';
        render();
      });
    });

    function bindPair(numEl, rangeEl, key) {
      if (!numEl || !rangeEl) return;
      numEl.addEventListener('input', () => {
        state[key] = Math.max(0, Number(numEl.value) || 0);
        state.preset = '';
        rangeEl.value = Math.min(Number(rangeEl.max), Math.max(Number(rangeEl.min), state[key]));
        render();
      });
      rangeEl.addEventListener('input', () => {
        state[key] = Number(rangeEl.value) || 0;
        state.preset = '';
        numEl.value = state[key];
        render();
      });
    }

    bindPair(inputNum, inputRange, 'inTok');
    bindPair(outputNum, outputRange, 'outTok');
    bindPair(reqsNum, reqsRange, 'reqs');

    if (turnsNum) turnsNum.addEventListener('input', () => { state.turns = Math.max(1, Number(turnsNum.value) || 1); state.preset = ''; render(); });
    if (stepsNum) stepsNum.addEventListener('input', () => { state.steps = Math.max(1, Number(stepsNum.value) || 1); state.preset = ''; render(); });
    if (stepAddNum) stepAddNum.addEventListener('input', () => { state.stepAdd = Math.max(0, Number(stepAddNum.value) || 0); state.preset = ''; render(); });
    if (cacheRange) cacheRange.addEventListener('input', () => { state.cachePct = Number(cacheRange.value) || 0; state.preset = ''; render(); });
    if (providerSelect) providerSelect.addEventListener('change', () => { populateModelOptions(providerSelect.value, state.modelId, quickFilter?.value || ''); render(); });
    if (quickFilter) quickFilter.addEventListener('input', () => { populateModelOptions(providerSelect?.value || '', state.modelId, quickFilter.value); render(); });
    modelSelect.addEventListener('change', () => { state.modelId = modelSelect.value; render(); });
    if (routerSelect) routerSelect.addEventListener('change', () => { state.routerModelId = routerSelect.value; render(); });
    if (routerPctRange) routerPctRange.addEventListener('input', () => { state.routerPct = Number(routerPctRange.value) || 0; render(); });

    if (promptBox) {
      promptBox.addEventListener('input', () => {
        updatePromptCounter();
        const est = estimateTokens(promptBox.value);
        if (est > 0) {
          state.inTok = est;
          render();
        }
      });
    }

    if (trimBtn && promptBox) {
      trimBtn.addEventListener('click', () => {
        const before = estimateTokens(promptBox.value);
        const trimmed = promptBox.value
          .replace(/[ \t]+/g, ' ')
          .replace(/\n{3,}/g, '\n\n')
          .split('\n')
          .map((l) => l.trim())
          .join('\n')
          .trim();
        promptBox.value = trimmed;
        const after = estimateTokens(trimmed);
        updatePromptCounter();
        if (after > 0) state.inTok = after;
        render();
        showToast(`Trimmed: saved ${Math.max(0, before - after)} tokens`);
      });
    }

    if (clearBtn && promptBox) {
      clearBtn.addEventListener('click', () => {
        promptBox.value = '';
        updatePromptCounter();
      });
    }

    if (copyLinkBtn) {
      copyLinkBtn.addEventListener('click', async () => {
        const ok = await copyText(window.location.href);
        showToast(ok ? 'Share link copied' : 'Copy failed');
      });
    }

    if (breakdownBtn && breakdownPanel) {
      breakdownBtn.addEventListener('click', () => {
        const open = breakdownPanel.hidden;
        breakdownPanel.hidden = !open;
        breakdownBtn.setAttribute('aria-expanded', String(open));
        breakdownBtn.textContent = open ? t('btnHideBreakdown') : t('btnBreakdown');
      });
    }

    if (copyMdBtn) {
      copyMdBtn.addEventListener('click', async () => {
        if (!lastSnapshot) return;
        const { model, cost, hybridMonthly, hybridSaved, hybridSavedPct, budgetModel, alts } = lastSnapshot;
        const hybridLine =
          hybridSaved < -0.0001
            ? `extra +${fmtMoney(Math.abs(hybridSaved))}/mo (+${Math.abs(hybridSavedPct)}%)`
            : hybridSaved > 0.0001
              ? `save ${fmtMoney(hybridSaved)}/mo (-${hybridSavedPct}%)`
              : 'no change';
        const lines = [
          `### AI API Cost Estimate (${model.providerName} ${model.displayName})`,
          `- **Mode:** ${state.mode} | **Daily units:** ${state.reqs} | **Cache hit:** ${state.cachePct}%`,
          `- **Monthly:** ${fmtMoney(cost.monthly)} | **Annual:** ${fmtMoney(cost.annual, 0)}`,
          `- **Hybrid (${state.routerPct}% → ${budgetModel.displayName}):** ${fmtMoney(hybridMonthly)}/mo (${hybridLine})`,
          '',
          '| Alternative | Monthly | Context |',
          '| --- | ---: | ---: |',
          ...alts.map((a) => `| ${a.model.providerName}: ${a.model.displayName} | ${fmtMoney(a.cost.monthly)} | ${fmtCtx(a.model.contextLength)} |`),
          '',
          `Generated with TokenCost: ${window.location.href}`,
        ];
        const ok = await copyText(lines.join('\n'));
        showToast(ok ? 'Markdown copied' : 'Copy failed');
      });
    }

    if (exportCsvBtn) {
      exportCsvBtn.addEventListener('click', () => {
        if (!lastSnapshot) return;
        const { tokens } = lastSnapshot;
        const rows = [['Model', 'Provider', 'Input/1M (USD)', 'Output/1M (USD)', 'Context', 'Monthly USD', 'Annual USD']];
        const top = models
          .filter((m) => m.hasPage || m.id === state.modelId)
          .slice(0, 25)
          .map((m) => ({ m, c: calcCostForModel(m, tokens) }))
          .sort((a, b) => a.c.monthly - b.c.monthly);
        for (const { m, c } of top) {
          rows.push([
            `"${m.displayName.replace(/"/g, '""')}"`,
            `"${m.providerName.replace(/"/g, '""')}"`,
            m.inputPer1M,
            m.outputPer1M,
            m.contextLength,
            c.monthly.toFixed(4),
            c.annual.toFixed(2),
          ]);
        }
        const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `tokencost-${state.mode}-estimate.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        showToast('CSV exported');
      });
    }

    rerenderCallbacks.push(() => {
      populateModelOptions(providerSelect?.value || '', state.modelId, quickFilter?.value || '');
      populateRouterOptions();
      updatePromptCounter();
      render();
    });

    updatePromptCounter();
    render();
  }

  function initModelTable(models) {
    const tbody = document.getElementById('models-tbody');
    const search = document.getElementById('table-search');
    const provider = document.getElementById('table-provider');
    const tier = document.getElementById('table-tier');
    const countEl = document.getElementById('table-count');
    if (!tbody) return;

    let sortKey = 'blendedPer1M';
    let sortDir = 1;
    let visibleLimit = 25;
    const moreBtn = document.getElementById('btn-show-more-models');

    const providers = buildProviderList(models);

    function renderProviders() {
      if (!provider) return;
      const cur = provider.value;
      provider.innerHTML =
        `<option value="">${escapeHtml(t('allProviders'))}</option>` +
        providers.map((p) => `<option value="${escapeHtml(p.slug)}">${escapeHtml(p.label)}</option>`).join('');
      provider.value = cur;
    }

    function render() {
      renderProviders();
      const q = (search?.value || '').trim().toLowerCase();
      const p = provider?.value || '';
      const ti = tier?.value || '';

      const filtered = models
        .filter((m) => {
          if (p && m.provider !== p) return false;
          if (ti && m.tier !== ti) return false;
          if (q && !`${m.id} ${m.name} ${m.providerName}`.toLowerCase().includes(q)) return false;
          return true;
        })
        .sort((a, b) => {
          const av = a[sortKey];
          const bv = b[sortKey];
          if (typeof av === 'string') return av.localeCompare(bv) * sortDir;
          return ((av || 0) - (bv || 0)) * sortDir;
        });

      const shown = filtered.slice(0, visibleLimit);
      if (countEl) {
        countEl.textContent =
          currentLang === 'zh'
            ? `顯示 ${shown.length} / ${filtered.length} 個模型`
            : `Showing ${shown.length} of ${filtered.length} matching models`;
      }
      if (moreBtn) {
        const remaining = filtered.length - shown.length;
        if (remaining > 0) {
          moreBtn.hidden = false;
          moreBtn.textContent =
            currentLang === 'zh' ? `顯示更多模型（尚餘 ${remaining} 筆）` : `Show more models (${remaining} left)`;
        } else {
          moreBtn.hidden = true;
        }
      }

      tbody.innerHTML = shown
        .map((m) => {
          const link = m.hasPage ? `${basePath}/models/${m.slug}/` : null;
          const nameCell = link ? `<a href="${link}">${escapeHtml(m.displayName)}</a>` : escapeHtml(m.displayName);
          return `<tr>
            <td><strong>${nameCell}</strong><br><span class="hint mono">${escapeHtml(m.id)}</span></td>
            <td>${escapeHtml(m.providerName)}</td>
            <td class="num">${fmtRate(m.inputPer1M)}</td>
            <td class="num">${fmtRate(m.outputPer1M)}</td>
            <td class="num hide-sm">${fmtCtx(m.contextLength)}</td>
            <td class="hide-sm"><span class="tier-tag tier-${escapeHtml(m.tier)}">${escapeHtml(m.tier)}</span></td>
            <td class="num"><button type="button" class="btn btn-sm" data-table-calc="${escapeHtml(m.id)}">${escapeHtml(t('btnCalc'))}</button></td>
          </tr>`;
        })
        .join('');

      tbody.querySelectorAll('[data-table-calc]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-table-calc');
          if (window.__TOKENCOST_SELECT_MODEL__) window.__TOKENCOST_SELECT_MODEL__(id);
        });
      });
    }

    document.querySelectorAll('[data-sort]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-sort');
        if (sortKey === key) sortDir *= -1;
        else {
          sortKey = key;
          sortDir = key === 'contextLength' ? -1 : 1;
        }
        render();
      });
    });

    if (moreBtn) {
      moreBtn.addEventListener('click', () => {
        visibleLimit += 50;
        render();
      });
    }
    if (search) search.addEventListener('input', () => { visibleLimit = 25; render(); });
    if (provider) provider.addEventListener('change', () => { visibleLimit = 25; render(); });
    if (tier) tier.addEventListener('change', () => { visibleLimit = 25; render(); });
    rerenderCallbacks.push(render);
    render();
  }

  function initCompareMiniCalc() {
    const root = document.getElementById('compare-calc');
    if (!root) return;
    const inA = Number(root.dataset.inA);
    const outA = Number(root.dataset.outA);
    const inB = Number(root.dataset.inB);
    const outB = Number(root.dataset.outB);
    const inputEl = document.getElementById('cmp-input');
    const outputEl = document.getElementById('cmp-output');
    const reqsEl = document.getElementById('cmp-reqs');
    const resA = document.getElementById('cmp-res-a');
    const resB = document.getElementById('cmp-res-b');
    const diffEl = document.getElementById('cmp-diff');
    const usageSummary = document.getElementById('cmp-usage-summary');
    const applyTopBtn = document.getElementById('btn-apply-top-scenario');
    const wbBanner = document.getElementById('cmp-workbench-banner');

    let exactMonthlyReqs = null;

    function getSavedState() {
      try {
        const raw = localStorage.getItem('tokencost-last-state');
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    }

    function renderWorkbenchBanner() {
      if (!wbBanner) return;
      const saved = getSavedState();
      if (!saved || !saved.query) {
        wbBanner.hidden = true;
        return;
      }
      wbBanner.hidden = false;
      const isMulti = saved.mode === 'chat' || saved.mode === 'agent';
      const note =
        currentLang === 'zh'
          ? isMulti
            ? `偵測到首頁設定為 ${saved.mode} 模式（${saved.reqs}/天）。本頁僅支援單次呼叫比較，完整多步估算請返回首頁。`
            : `偵測到首頁用量：${saved.reqs}/天 · ${saved.inTok} 入 / ${saved.outTok} 出`
          : isMulti
            ? `Your workbench uses ${saved.mode} mode (${saved.reqs}/day). This page compares single-call requests only.`
            : `Saved workbench usage: ${saved.reqs}/day · ${saved.inTok} in / ${saved.outTok} out`;
      wbBanner.innerHTML =
        `<span>${escapeHtml(note)}</span>` +
        `<div style="display:flex;gap:6px;flex-wrap:wrap;">` +
        `<button type="button" class="btn btn-sm" id="btn-apply-wb-usage">${currentLang === 'zh' ? '沿用我的用量' : 'Apply my usage'}</button>` +
        `<a class="btn btn-sm" href="${basePath}/?${escapeHtml(saved.query)}#calculator">${currentLang === 'zh' ? '返回原首頁試算' : 'Back to workbench'}</a>` +
        `</div>`;
      const btn = document.getElementById('btn-apply-wb-usage');
      if (btn) {
        btn.addEventListener('click', () => {
          exactMonthlyReqs = null;
          if (inputEl) inputEl.value = saved.inTok;
          if (outputEl) outputEl.value = saved.outTok;
          if (reqsEl) reqsEl.value = saved.reqs;
          update();
          showToast(currentLang === 'zh' ? '已沿用首頁用量' : 'Applied workbench usage');
        });
      }
    }

    function update() {
      const inp = Math.max(0, Number(inputEl?.value) || 0);
      const out = Math.max(0, Number(outputEl?.value) || 0);
      const reqs = Math.max(0, Number(reqsEl?.value) || 0);
      const monthlyReqs = exactMonthlyReqs !== null ? exactMonthlyReqs : reqs * 30;
      const mA = ((inp / 1e6) * inA + (out / 1e6) * outA) * monthlyReqs;
      const mB = ((inp / 1e6) * inB + (out / 1e6) * outB) * monthlyReqs;
      if (usageSummary) {
        usageSummary.textContent =
          currentLang === 'zh'
            ? `目前月用量：${Math.round(monthlyReqs).toLocaleString('en-US')} 次/月（約 ${Math.round(monthlyReqs / 30).toLocaleString('en-US')} 次/天 · ${inp.toLocaleString('en-US')} 入 / ${out.toLocaleString('en-US')} 出）`
            : `Monthly volume: ${Math.round(monthlyReqs).toLocaleString('en-US')} req/mo (${Math.round(monthlyReqs / 30).toLocaleString('en-US')}/day · ${inp.toLocaleString('en-US')} in / ${out.toLocaleString('en-US')} out)`;
      }
      if (resA) resA.textContent = fmtMoney(mA);
      if (resB) resB.textContent = fmtMoney(mB);
      if (diffEl) {
        const diff = Math.abs(mA - mB);
        if (diff < 0.001) {
          diffEl.textContent = currentLang === 'zh' ? '兩者月費相同' : 'Identical monthly cost';
        } else {
          const cheaper = mA < mB ? root.dataset.nameA : root.dataset.nameB;
          const pctStr = formatSavingsPct(Math.min(mA, mB), Math.max(mA, mB));
          diffEl.textContent =
            currentLang === 'zh'
              ? `${cheaper} 每月省 ${fmtMoney(diff)}（便宜 ${pctStr}）`
              : `${cheaper} saves ${fmtMoney(diff)}/mo (${pctStr} cheaper)`;
        }
      }
      renderWorkbenchBanner();
    }

    if (applyTopBtn) {
      applyTopBtn.addEventListener('click', () => {
        exactMonthlyReqs = 100000;
        if (inputEl) inputEl.value = 1500;
        if (outputEl) outputEl.value = 500;
        if (reqsEl) reqsEl.value = (100000 / 30).toFixed(2);
        update();
        showToast(currentLang === 'zh' ? '已套用上方 10 萬次/月範例' : 'Applied 100K/mo scenario');
      });
    }

    [inputEl, outputEl, reqsEl].forEach(
      (el) =>
        el &&
        el.addEventListener('input', () => {
          exactMonthlyReqs = null;
          update();
        })
    );
    rerenderCallbacks.push(update);
    update();
  }

  function initBudgetSimulator() {
    const sim = document.getElementById('budget-sim');
    if (!sim) return;
    const spendEl = document.getElementById('sim-daily-spend');
    const limitEl = document.getElementById('sim-daily-limit');
    const monthEl = document.getElementById('sim-month-spend');
    const monthLimitEl = document.getElementById('sim-month-limit');
    const badgeEl = document.getElementById('sim-status-badge');
    const errEl = document.getElementById('sim-validation-error');
    const outEl = document.getElementById('sim-output');

    function parseStrict(el, label, mustBePositive) {
      const raw = String(el?.value ?? '').trim();
      if (raw === '') return { ok: false, msg: currentLang === 'zh' ? `${label}不可空白。` : `${label} is required.` };
      const num = Number(raw);
      if (!Number.isFinite(num)) return { ok: false, msg: currentLang === 'zh' ? `${label}必須是有效數字。` : `${label} must be a valid number.` };
      if (mustBePositive && num <= 0) return { ok: false, msg: currentLang === 'zh' ? `${label}須大於 0。` : `${label} must be greater than 0.` };
      if (!mustBePositive && num < 0) return { ok: false, msg: currentLang === 'zh' ? `${label}不可小於 0。` : `${label} cannot be negative.` };
      return { ok: true, value: num };
    }

    function update() {
      const dSpend = parseStrict(spendEl, currentLang === 'zh' ? '今日花費' : 'Daily spend', false);
      const dLimit = parseStrict(limitEl, currentLang === 'zh' ? '每日上限' : 'Daily limit', true);
      const mSpend = parseStrict(monthEl, currentLang === 'zh' ? '本月花費' : 'Monthly spend', false);
      const mLimit = parseStrict(monthLimitEl, currentLang === 'zh' ? '每月上限' : 'Monthly limit', true);
      const errors = [dSpend, dLimit, mSpend, mLimit].filter((x) => !x.ok).map((x) => x.msg);

      if (errors.length) {
        if (errEl) {
          errEl.hidden = false;
          errEl.textContent = errors.join(' ');
        }
        if (badgeEl) {
          badgeEl.textContent = currentLang === 'zh' ? '輸入無效' : 'INVALID';
          badgeEl.className = 'budget-sim-status invalid';
        }
        if (outEl) {
          outEl.textContent =
            currentLang === 'zh'
              ? '請先修正上方無效欄位，再執行警報試算。'
              : 'Fix invalid budget inputs above to run the alert simulation.';
        }
        return;
      }

      if (errEl) {
        errEl.hidden = true;
        errEl.textContent = '';
      }

      const ds = dSpend.value;
      const dl = dLimit.value;
      const ms = mSpend.value;
      const ml = mLimit.value;
      const dPct = (ds / dl) * 100;
      const mPct = (ms / ml) * 100;
      const rank = { OK: 0, WARNING: 1, AT_LIMIT: 2, CRITICAL: 3 };
      let status = 'OK';
      const elevate = (next) => { if (rank[next] > rank[status]) status = next; };
      const findings = [];

      if (ds > dl + 1e-6) {
        elevate('CRITICAL');
        const over = ds - dl;
        const overStr = fmtMoney(over, currentCurrency === 'USD' || currentCurrency === 'EUR' ? 2 : 0);
        findings.push(
          currentLang === 'zh'
            ? `今日花費已超支 ${overStr}（花費 ${fmtMoney(ds)} / 上限 ${fmtMoney(dl)}）`
            : `Daily spend ${fmtMoney(ds)} exceeded limit ${fmtMoney(dl)} by ${overStr}`
        );
      } else if (Math.abs(ds - dl) <= 1e-6) {
        elevate('AT_LIMIT');
        findings.push(
          currentLang === 'zh'
            ? `今日花費已達上限 ${fmtMoney(dl)}（100%）`
            : `Daily spend ${fmtMoney(ds)} reached limit ${fmtMoney(dl)} (100%)`
        );
      } else if (dPct >= 80) {
        elevate('WARNING');
        findings.push(
          currentLang === 'zh'
            ? `今日花費已達上限的 ${dPct.toFixed(0)}%（${fmtMoney(ds)} / ${fmtMoney(dl)}）`
            : `Daily spend ${fmtMoney(ds)} reached ${dPct.toFixed(0)}% of ${fmtMoney(dl)}`
        );
      }

      if (ms > ml + 1e-6) {
        elevate('CRITICAL');
        const over = ms - ml;
        const overStr = fmtMoney(over, currentCurrency === 'USD' || currentCurrency === 'EUR' ? 2 : 0);
        findings.push(
          currentLang === 'zh'
            ? `本月花費已超支 ${overStr}（花費 ${fmtMoney(ms)} / 上限 ${fmtMoney(ml)}）`
            : `Monthly spend ${fmtMoney(ms)} exceeded limit ${fmtMoney(ml)} by ${overStr}`
        );
      } else if (Math.abs(ms - ml) <= 1e-6) {
        elevate('AT_LIMIT');
        findings.push(
          currentLang === 'zh'
            ? `本月花費已達上限 ${fmtMoney(ml)}（100%）`
            : `Monthly spend ${fmtMoney(ms)} reached limit ${fmtMoney(ml)} (100%)`
        );
      } else if (mPct >= 80) {
        elevate('WARNING');
        findings.push(
          currentLang === 'zh'
            ? `本月花費已達上限的 ${mPct.toFixed(0)}%（${fmtMoney(ms)} / ${fmtMoney(ml)}）`
            : `Monthly spend ${fmtMoney(ms)} reached ${mPct.toFixed(0)}% of ${fmtMoney(ml)}`
        );
      }

      if (badgeEl) {
        badgeEl.textContent =
          currentLang === 'zh'
            ? status === 'AT_LIMIT'
              ? '已達上限'
              : status === 'CRITICAL'
                ? '超支警告'
                : status
            : status === 'AT_LIMIT'
              ? 'AT LIMIT'
              : status;
        badgeEl.className = `budget-sim-status${status === 'WARNING' ? ' warning' : status === 'AT_LIMIT' ? ' at-limit' : status === 'CRITICAL' ? ' critical' : ''}`;
      }
      if (outEl) {
        outEl.textContent = [
          `[AI API Budget Guard] Status: ${status}`,
          `Source: OpenRouter API (/api/v1/auth/key)`,
          `Daily:   ${fmtMoney(ds)} / ${fmtMoney(dl)} (${dPct.toFixed(1)}%)`,
          `Monthly: ${fmtMoney(ms)} / ${fmtMoney(ml)} (${mPct.toFixed(1)}%)`,
          findings.length ? `Alerts:\n${findings.map((f) => `  - ${f}`).join('\n')}` : 'Alerts: None',
        ].join('\n');
      }
    }

    [spendEl, limitEl, monthEl, monthLimitEl].forEach((el) => el && el.addEventListener('input', update));
    rerenderCallbacks.push(update);
    update();
  }

  async function boot() {
    initHeaderControls();
    initKeyboardShortcuts();
    initCompareMiniCalc();
    initBudgetSimulator();
    if (!document.getElementById('calc-model') && !document.getElementById('models-tbody')) return;
    try {
      const res = await fetch(`${basePath}/data/models.json`);
      if (!res.ok) return;
      const data = await res.json();
      const models = Array.isArray(data.models) ? data.models : [];
      if (!models.length) return;
      initHomeCalculator(models);
      initModelTable(models);
    } catch {
      // Static HTML fallback remains visible
    }
  }

  boot();
})();
