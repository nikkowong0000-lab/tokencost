(function () {
  const cfg = window.__TOKENCOST__ || { basePath: '', defaultModelId: '' };
  const basePath = cfg.basePath || '';

  function fmtUsd(value, decimals) {
    if (!Number.isFinite(value)) return '$0.00';
    if (value === 0) return '$0.00';
    if (typeof decimals === 'number') {
      return `$${value.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
    }
    if (value < 0.01) return `$${value.toFixed(5)}`;
    if (value < 1) return `$${value.toFixed(4)}`;
    return `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  function fmtRate(value) {
    if (value === 0) return 'Free';
    if (value < 0.01) return `$${value.toFixed(4)}`;
    if (value < 1) return `$${value.toFixed(3)}`;
    return `$${value.toFixed(2)}`;
  }

  function fmtCtx(tokens) {
    if (!tokens) return '—';
    if (tokens >= 1000000) return `${(tokens / 1000000).toFixed(tokens % 1000000 === 0 ? 0 : 1)}M`;
    return `${Math.round(tokens / 1000)}K`;
  }

  function estimateTokens(text) {
    if (!text) return 0;
    const trimmed = text.trim();
    if (!trimmed) return 0;
    // Standard rough heuristic (~4 chars per token for English, slightly denser for code/CJK)
    const cjk = (trimmed.match(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g) || []).length;
    const rest = trimmed.length - cjk;
    return Math.max(1, Math.ceil(rest / 4 + cjk * 1.2));
  }

  function calcCost(model, inputTokens, outputTokens, dailyReqs, useCache) {
    const effectiveInputRate =
      useCache && model.cacheReadPer1M !== null && model.cacheReadPer1M !== undefined
        ? model.inputPer1M * 0.3 + model.cacheReadPer1M * 0.7
        : model.inputPer1M;
    const perReq = (inputTokens / 1e6) * effectiveInputRate + (outputTokens / 1e6) * model.outputPer1M;
    const daily = perReq * dailyReqs;
    const monthly = daily * 30;
    const annual = daily * 365;
    return { perReq, daily, monthly, annual };
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  async function initHomeCalculator(models) {
    const modelSelect = document.getElementById('calc-model');
    const providerSelect = document.getElementById('calc-provider');
    const inputNum = document.getElementById('calc-input-tokens');
    const inputRange = document.getElementById('calc-input-range');
    const outputNum = document.getElementById('calc-output-tokens');
    const outputRange = document.getElementById('calc-output-range');
    const reqsNum = document.getElementById('calc-daily-reqs');
    const reqsRange = document.getElementById('calc-daily-range');
    const promptBox = document.getElementById('calc-sample-prompt');
    const promptEstimate = document.getElementById('prompt-token-estimate');
    const cacheToggle = document.getElementById('calc-cache-toggle');

    if (!modelSelect) return;

    const outReq = document.getElementById('out-req');
    const outDay = document.getElementById('out-day');
    const outMonth = document.getElementById('out-month');
    const outYear = document.getElementById('out-year');
    const outRateIn = document.getElementById('out-rate-in');
    const outRateOut = document.getElementById('out-rate-out');
    const outCtx = document.getElementById('out-ctx');
    const savingsList = document.getElementById('savings-list');

    function populateModelOptions(filterProvider, preserveId) {
      const list = filterProvider ? models.filter((m) => m.provider === filterProvider) : models;
      modelSelect.innerHTML = list
        .map((m) => `<option value="${escapeHtml(m.id)}">${escapeHtml(m.providerName)}: ${escapeHtml(m.displayName)} (${fmtRate(m.blendedPer1M)}/1M)</option>`)
        .join('');
      const target = list.find((m) => m.id === preserveId) || list[0];
      if (target) modelSelect.value = target.id;
    }

    const providers = [...new Map(models.map((m) => [m.provider, m.providerName])).entries()]
      .sort((a, b) => a[1].localeCompare(b[1]));
    if (providerSelect) {
      providerSelect.innerHTML =
        '<option value="">All providers</option>' +
        providers.map(([slug, name]) => `<option value="${escapeHtml(slug)}">${escapeHtml(name)}</option>`).join('');
    }

    populateModelOptions('', cfg.defaultModelId || models[0]?.id);

    function syncPair(numEl, rangeEl) {
      if (!numEl || !rangeEl) return;
      numEl.addEventListener('input', () => {
        rangeEl.value = Math.min(Number(rangeEl.max), Math.max(Number(rangeEl.min), Number(numEl.value) || 0));
        render();
      });
      rangeEl.addEventListener('input', () => {
        numEl.value = rangeEl.value;
        render();
      });
    }

    syncPair(inputNum, inputRange);
    syncPair(outputNum, outputRange);
    syncPair(reqsNum, reqsRange);

    if (providerSelect) {
      providerSelect.addEventListener('change', () => {
        populateModelOptions(providerSelect.value, modelSelect.value);
        render();
      });
    }

    modelSelect.addEventListener('change', render);
    if (cacheToggle) cacheToggle.addEventListener('change', render);

    if (promptBox) {
      promptBox.addEventListener('input', () => {
        const est = estimateTokens(promptBox.value);
        if (promptEstimate) {
          promptEstimate.textContent = est > 0 ? `Estimated ~${est.toLocaleString('en-US')} input tokens` : 'Paste text to auto-fill input tokens';
        }
        if (est > 0 && inputNum) {
          inputNum.value = est;
          if (inputRange) inputRange.value = Math.min(Number(inputRange.max), est);
          render();
        }
      });
    }

    function render() {
      const model = models.find((m) => m.id === modelSelect.value) || models[0];
      if (!model) return;
      const inTok = Math.max(0, Number(inputNum?.value) || 0);
      const outTok = Math.max(0, Number(outputNum?.value) || 0);
      const reqs = Math.max(0, Number(reqsNum?.value) || 0);
      const useCache = Boolean(cacheToggle?.checked);

      const cost = calcCost(model, inTok, outTok, reqs, useCache);
      if (outReq) outReq.textContent = fmtUsd(cost.perReq);
      if (outDay) outDay.textContent = fmtUsd(cost.daily);
      if (outMonth) outMonth.textContent = fmtUsd(cost.monthly);
      if (outYear) outYear.textContent = fmtUsd(cost.annual, 0);
      if (outRateIn) outRateIn.textContent = fmtRate(model.inputPer1M);
      if (outRateOut) outRateOut.textContent = fmtRate(model.outputPer1M);
      if (outCtx) outCtx.textContent = fmtCtx(model.contextLength);

      if (savingsList) {
        if (cost.monthly <= 0) {
          savingsList.innerHTML = '<div class="savings-item"><div><strong>Already free</strong><span class="savings-sub">No lower-cost alternative available.</span></div></div>';
          return;
        }
        const alts = models
          .filter((m) => m.id !== model.id && m.provider !== model.provider && m.contextLength >= Math.min(model.contextLength, 128000))
          .map((m) => ({ model: m, cost: calcCost(m, inTok, outTok, reqs, useCache) }))
          .filter((x) => x.cost.monthly < cost.monthly * 0.92 && x.cost.monthly >= 0)
          .sort((a, b) => {
            // Prefer non-free paid budget models first unless nothing else exists
            if ((a.cost.monthly === 0) !== (b.cost.monthly === 0)) {
              return a.cost.monthly === 0 ? 1 : -1;
            }
            return b.model.blendedPer1M - a.model.blendedPer1M;
          });

        const picks = alts.slice(0, 3);
        if (!picks.length) {
          savingsList.innerHTML = '<div class="savings-item"><div><strong>Lowest tier selected</strong><span class="savings-sub">This model is already among the cheapest options.</span></div></div>';
        } else {
          savingsList.innerHTML = picks
            .map(({ model: alt, cost: altCost }) => {
              const saved = cost.monthly - altCost.monthly;
              const pct = Math.round((saved / cost.monthly) * 100);
              return `<div class="savings-item">
                <div>
                  <strong>${escapeHtml(alt.providerName)}: ${escapeHtml(alt.displayName)}</strong>
                  <span class="savings-sub">${fmtUsd(altCost.monthly)}/mo · ${fmtCtx(alt.contextLength)} ctx</span>
                </div>
                <span class="savings-badge">Save ${pct}% (${fmtUsd(saved)})</span>
              </div>`;
            })
            .join('');
        }
      }
    }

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

    if (provider) {
      const providers = [...new Map(models.map((m) => [m.provider, m.providerName])).entries()]
        .sort((a, b) => a[1].localeCompare(b[1]));
      provider.innerHTML =
        '<option value="">All providers</option>' +
        providers.map(([slug, name]) => `<option value="${escapeHtml(slug)}">${escapeHtml(name)}</option>`).join('');
    }

    function render() {
      const q = (search?.value || '').trim().toLowerCase();
      const p = provider?.value || '';
      const t = tier?.value || '';

      const filtered = models
        .filter((m) => {
          if (p && m.provider !== p) return false;
          if (t && m.tier !== t) return false;
          if (q && !(`${m.id} ${m.name} ${m.providerName}`.toLowerCase().includes(q))) return false;
          return true;
        })
        .sort((a, b) => {
          const av = a[sortKey];
          const bv = b[sortKey];
          if (typeof av === 'string') return av.localeCompare(bv) * sortDir;
          return ((av || 0) - (bv || 0)) * sortDir;
        });

      const shown = filtered.slice(0, 120);
      if (countEl) countEl.textContent = `Showing ${shown.length} of ${filtered.length} matching models`;

      tbody.innerHTML = shown
        .map((m) => {
          const link = m.hasPage ? `${basePath}/models/${m.slug}/` : null;
          const nameCell = link
            ? `<a href="${link}">${escapeHtml(m.displayName)}</a>`
            : escapeHtml(m.displayName);
          return `<tr>
            <td><strong>${nameCell}</strong><br><span class="hint mono">${escapeHtml(m.id)}</span></td>
            <td>${escapeHtml(m.providerName)}</td>
            <td class="num">${fmtRate(m.inputPer1M)}</td>
            <td class="num">${fmtRate(m.outputPer1M)}</td>
            <td class="num hide-sm">${fmtCtx(m.contextLength)}</td>
            <td class="hide-sm"><span class="tier-tag tier-${escapeHtml(m.tier)}">${escapeHtml(m.tier)}</span></td>
          </tr>`;
        })
        .join('');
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

    if (search) search.addEventListener('input', render);
    if (provider) provider.addEventListener('change', render);
    if (tier) tier.addEventListener('change', render);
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

    function update() {
      const inp = Math.max(0, Number(inputEl?.value) || 0);
      const out = Math.max(0, Number(outputEl?.value) || 0);
      const reqs = Math.max(0, Number(reqsEl?.value) || 0);
      const mA = ((inp / 1e6) * inA + (out / 1e6) * outA) * reqs * 30;
      const mB = ((inp / 1e6) * inB + (out / 1e6) * outB) * reqs * 30;
      if (resA) resA.textContent = fmtUsd(mA);
      if (resB) resB.textContent = fmtUsd(mB);
      if (diffEl) {
        const diff = Math.abs(mA - mB);
        if (diff < 0.001) {
          diffEl.textContent = 'Identical monthly cost';
        } else {
          const cheaper = mA < mB ? root.dataset.nameA : root.dataset.nameB;
          const higher = Math.max(mA, mB);
          const pct = higher > 0 ? Math.round((diff / higher) * 100) : 0;
          diffEl.textContent = `${cheaper} saves ${fmtUsd(diff)}/mo (${pct}%)`;
        }
      }
    }

    [inputEl, outputEl, reqsEl].forEach((el) => el && el.addEventListener('input', update));
    update();
  }

  async function boot() {
    initCompareMiniCalc();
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
