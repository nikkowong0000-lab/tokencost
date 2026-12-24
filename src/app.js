(function () {
  const cfg = window.__TOKENCOST__ || { basePath: '', defaultModelId: '' };
  const basePath = cfg.basePath || '';

  const PRESETS = {
    'coding-agent': {
      label: 'Coding Agent',
      mode: 'agent',
      inTok: 6000,
      outTok: 800,
      reqs: 40,
      turns: 6,
      steps: 8,
      stepAdd: 1200,
      cachePct: 75,
    },
    'support-bot': {
      label: 'Support Chatbot',
      mode: 'chat',
      inTok: 1200,
      outTok: 350,
      reqs: 1500,
      turns: 6,
      steps: 6,
      stepAdd: 800,
      cachePct: 60,
    },
    'rag-qa': {
      label: 'RAG Q&A',
      mode: 'single',
      inTok: 4500,
      outTok: 400,
      reqs: 2000,
      turns: 5,
      steps: 6,
      stepAdd: 800,
      cachePct: 40,
    },
    'batch-sum': {
      label: 'Batch Summarizer',
      mode: 'single',
      inTok: 3000,
      outTok: 300,
      reqs: 5000,
      turns: 5,
      steps: 6,
      stepAdd: 800,
      cachePct: 0,
    },
    'personal': {
      label: 'Personal Assistant',
      mode: 'chat',
      inTok: 800,
      outTok: 400,
      reqs: 25,
      turns: 5,
      steps: 6,
      stepAdd: 800,
      cachePct: 50,
    },
  };

  function fmtUsd(value, decimals) {
    if (!Number.isFinite(value) || value === 0) return '$0.00';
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

  function computeWorkloadTokens(state) {
    const inTok = Math.max(0, Number(state.inTok) || 0);
    const outTok = Math.max(0, Number(state.outTok) || 0);
    const reqs = Math.max(0, Number(state.reqs) || 0);
    const turns = Math.max(1, Math.round(Number(state.turns) || 1));
    const steps = Math.max(1, Math.round(Number(state.steps) || 1));
    const stepAdd = Math.max(0, Number(state.stepAdd) || 0);
    const cacheRatio = Math.min(0.95, Math.max(0, (Number(state.cachePct) || 0) / 100));

    let freshInPerUnit = inTok;
    let cachedInPerUnit = 0;
    let outPerUnit = outTok;

    if (state.mode === 'chat') {
      // Turn k re-sends prior turns' user+assistant tokens plus current user input
      // Total input across T turns = T * inTok + (T*(T-1)/2) * (inTok + outTok)
      const totalIn = turns * inTok + (turns * (turns - 1) * 0.5) * (inTok + outTok);
      const repeatableIn = Math.max(0, totalIn - inTok);
      cachedInPerUnit = repeatableIn * cacheRatio;
      freshInPerUnit = totalIn - cachedInPerUnit;
      outPerUnit = turns * outTok;
    } else if (state.mode === 'agent') {
      // Step k (0..S-1) sees base prompt + k * (stepAdd + outTok)
      const totalIn = steps * inTok + (steps * (steps - 1) * 0.5) * (stepAdd + outTok);
      const repeatableIn = Math.max(0, totalIn - inTok);
      cachedInPerUnit = repeatableIn * cacheRatio;
      freshInPerUnit = totalIn - cachedInPerUnit;
      outPerUnit = steps * outTok;
    } else {
      // Single call: cacheRatio applies to prompt tokens
      cachedInPerUnit = inTok * cacheRatio;
      freshInPerUnit = inTok - cachedInPerUnit;
      outPerUnit = outTok;
    }

    return { freshInPerUnit, cachedInPerUnit, outPerUnit, reqs };
  }

  function calcCostForModel(model, tokens) {
    const cacheRate =
      model.cacheReadPer1M !== null && model.cacheReadPer1M !== undefined
        ? model.cacheReadPer1M
        : model.inputPer1M;
    const perUnit =
      (tokens.freshInPerUnit / 1e6) * model.inputPer1M +
      (tokens.cachedInPerUnit / 1e6) * cacheRate +
      (tokens.outPerUnit / 1e6) * model.outputPer1M;
    const daily = perUnit * tokens.reqs;
    return {
      perUnit,
      daily,
      monthly: daily * 30,
      annual: daily * 365,
    };
  }

  function initThemeToggle() {
    const btn = document.getElementById('theme-toggle');
    if (!btn) return;
    function syncLabel() {
      const dark = document.documentElement.getAttribute('data-theme') === 'dark';
      btn.textContent = dark ? 'Light' : 'Dark';
      btn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    }
    btn.addEventListener('click', () => {
      const dark = document.documentElement.getAttribute('data-theme') === 'dark';
      const next = dark ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try {
        localStorage.setItem('tokencost-theme', next);
      } catch {
        // ignore storage restrictions
      }
      syncLabel();
    });
    syncLabel();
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

  function flashButton(btn, label) {
    if (!btn) return;
    const prev = btn.textContent;
    btn.textContent = label;
    btn.disabled = true;
    setTimeout(() => {
      btn.textContent = prev;
      btn.disabled = false;
    }, 1500);
  }

  function initHomeCalculator(models) {
    const modelSelect = document.getElementById('calc-model');
    if (!modelSelect) return;

    const providerSelect = document.getElementById('calc-provider');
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
    const reqsLabel = document.getElementById('daily-reqs-label');
    const inputLabel = document.getElementById('input-tokens-label');
    const modeChatFields = document.getElementById('mode-chat-fields');
    const modeAgentFields = document.getElementById('mode-agent-fields');

    const routerSelect = document.getElementById('router-budget-model');
    const routerPctRange = document.getElementById('router-pct');
    const routerPctLabel = document.getElementById('router-pct-label');
    const routerPrimaryEl = document.getElementById('router-primary-cost');
    const routerHybridEl = document.getElementById('router-hybrid-cost');
    const routerSavedEl = document.getElementById('router-saved-cost');

    const outReq = document.getElementById('out-req');
    const outDay = document.getElementById('out-day');
    const outMonth = document.getElementById('out-month');
    const outYear = document.getElementById('out-year');
    const outUnitLabel = document.getElementById('out-unit-label');
    const outRateIn = document.getElementById('out-rate-in');
    const outRateOut = document.getElementById('out-rate-out');
    const outCtx = document.getElementById('out-ctx');
    const breakevenBox = document.getElementById('breakeven-box');
    const savingsList = document.getElementById('savings-list');
    const liveChart = document.getElementById('live-chart');

    const copyLinkBtn = document.getElementById('btn-copy-link');
    const copyMdBtn = document.getElementById('btn-copy-md');
    const exportCsvBtn = document.getElementById('btn-export-csv');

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
    };

    // Hydrate from URL query params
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

    // Default budget model for Hybrid Router
    if (!state.routerModelId) {
      const budgetCandidates = models.filter(
        (m) => m.blendedPer1M > 0 && m.blendedPer1M < 0.6 && !/:free|:batch|:tee|-tee/i.test(m.id)
      );
      state.routerModelId = (budgetCandidates[0] || models[models.length - 1]).id;
    }

    function populateModelOptions(filterProvider, preserveId) {
      const list = filterProvider ? models.filter((m) => m.provider === filterProvider) : models;
      modelSelect.innerHTML = list
        .map(
          (m) =>
            `<option value="${escapeHtml(m.id)}">${escapeHtml(m.providerName)}: ${escapeHtml(m.displayName)} (${fmtRate(m.blendedPer1M)}/1M)</option>`
        )
        .join('');
      const target = list.find((m) => m.id === preserveId) || list[0];
      if (target) {
        modelSelect.value = target.id;
        state.modelId = target.id;
      }
    }

    const providers = [...new Map(models.map((m) => [m.provider, m.providerName])).entries()].sort((a, b) =>
      a[1].localeCompare(b[1])
    );
    if (providerSelect) {
      providerSelect.innerHTML =
        '<option value="">All providers</option>' +
        providers.map(([slug, name]) => `<option value="${escapeHtml(slug)}">${escapeHtml(name)}</option>`).join('');
    }
    populateModelOptions('', state.modelId);

    if (routerSelect) {
      const routerPool = [...models]
        .filter((m) => m.blendedPer1M > 0 && m.blendedPer1M < 2.5)
        .sort((a, b) => a.blendedPer1M - b.blendedPer1M)
        .slice(0, 60);
      if (!routerPool.some((m) => m.id === state.routerModelId)) {
        const cur = models.find((m) => m.id === state.routerModelId);
        if (cur) routerPool.unshift(cur);
      }
      routerSelect.innerHTML = routerPool
        .map(
          (m) =>
            `<option value="${escapeHtml(m.id)}">${escapeHtml(m.providerName)}: ${escapeHtml(m.displayName)} (${fmtRate(m.blendedPer1M)}/1M)</option>`
        )
        .join('');
      routerSelect.value = state.routerModelId;
    }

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
      if (reqsLabel) {
        reqsLabel.textContent =
          state.mode === 'chat' ? 'Chats / day' : state.mode === 'agent' ? 'Agent tasks / day' : 'Daily requests';
      }
      if (inputLabel) {
        inputLabel.textContent =
          state.mode === 'agent'
            ? 'Base prompt + tools tokens'
            : state.mode === 'chat'
              ? 'Avg user tokens / turn'
              : 'Input tokens / request';
      }
      if (outUnitLabel) {
        outUnitLabel.textContent =
          state.mode === 'chat' ? 'Per chat' : state.mode === 'agent' ? 'Per task' : 'Per request';
      }
    }

    function syncUrl() {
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
      try {
        window.history.replaceState(null, '', `${window.location.pathname}?${q.toString()}${window.location.hash}`);
      } catch {
        // ignore if disallowed
      }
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

    function render() {
      const model = models.find((m) => m.id === state.modelId) || models[0];
      const budgetModel = models.find((m) => m.id === state.routerModelId) || models[models.length - 1];
      const tokens = computeWorkloadTokens(state);
      const cost = calcCostForModel(model, tokens);
      const budgetCost = calcCostForModel(budgetModel, tokens);

      if (outReq) outReq.textContent = fmtUsd(cost.perUnit);
      if (outDay) outDay.textContent = fmtUsd(cost.daily);
      if (outMonth) outMonth.textContent = fmtUsd(cost.monthly);
      if (outYear) outYear.textContent = fmtUsd(cost.annual, 0);
      if (outRateIn) outRateIn.textContent = fmtRate(model.inputPer1M);
      if (outRateOut) outRateOut.textContent = fmtRate(model.outputPer1M);
      if (outCtx) outCtx.textContent = fmtCtx(model.contextLength);

      // Break-even vs $20 Pro / $200 Max flat subscriptions
      if (breakevenBox) {
        const diff20 = cost.monthly - 20;
        const diff200 = cost.monthly - 200;
        const row20 =
          diff20 <= 0
            ? `<span class="breakeven-win">API saves ${fmtUsd(Math.abs(diff20))}/mo vs $20 Pro</span>`
            : `<span class="breakeven-over">$20 Pro saves ${fmtUsd(diff20)}/mo</span>`;
        const row200 =
          diff200 <= 0
            ? `<span class="breakeven-win">API saves ${fmtUsd(Math.abs(diff200))}/mo vs $200 Max</span>`
            : `<span class="breakeven-over">$200 Max saves ${fmtUsd(diff200)}/mo</span>`;
        breakevenBox.innerHTML =
          `<div class="breakeven-row"><span>vs $20/mo Pro plan</span><strong>${row20}</strong></div>` +
          `<div class="breakeven-row"><span>vs $200/mo Max plan</span><strong>${row200}</strong></div>`;
      }

      // Hybrid router calculation
      const routeRatio = Math.min(0.95, Math.max(0, state.routerPct / 100));
      const hybridMonthly = cost.monthly * (1 - routeRatio) + budgetCost.monthly * routeRatio;
      const hybridSaved = Math.max(0, cost.monthly - hybridMonthly);
      const hybridSavedPct = cost.monthly > 0 ? Math.round((hybridSaved / cost.monthly) * 100) : 0;
      if (routerPrimaryEl) routerPrimaryEl.textContent = fmtUsd(cost.monthly);
      if (routerHybridEl) routerHybridEl.textContent = fmtUsd(hybridMonthly);
      if (routerSavedEl) routerSavedEl.textContent = `${fmtUsd(hybridSaved)} (${hybridSavedPct}%)`;

      // Switch & Save alternatives
      const alts = models
        .filter(
          (m) =>
            m.id !== model.id &&
            m.provider !== model.provider &&
            m.contextLength >= Math.min(model.contextLength, 128000) &&
            !/:free|:batch|:tee|-tee|guard|embed/i.test(m.id)
        )
        .map((m) => ({ model: m, cost: calcCostForModel(m, tokens) }))
        .filter((x) => x.cost.monthly < cost.monthly * 0.92 && x.cost.monthly > 0)
        .sort((a, b) => b.model.blendedPer1M - a.model.blendedPer1M)
        .slice(0, 3);

      if (savingsList) {
        if (cost.monthly <= 0) {
          savingsList.innerHTML =
            '<div class="savings-item"><div><strong>Already free</strong><span class="savings-sub">No lower-cost alternative available.</span></div></div>';
        } else if (!alts.length) {
          savingsList.innerHTML =
            '<div class="savings-item"><div><strong>Lowest tier selected</strong><span class="savings-sub">This model is already among the cheapest paid options.</span></div></div>';
        } else {
          savingsList.innerHTML = alts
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

      // Live Cross-Provider Horizontal Bar Chart
      if (liveChart) {
        const chartData = getChartModels(model)
          .map((m) => ({ model: m, monthly: calcCostForModel(m, tokens).monthly }))
          .sort((a, b) => a.monthly - b.monthly);
        const maxVal = Math.max(0.01, ...chartData.map((d) => d.monthly));

        liveChart.innerHTML = chartData
          .map(({ model: m, monthly }) => {
            const scale = Math.max(0.02, monthly / maxVal);
            const selected = m.id === model.id;
            return `<button type="button" class="chart-row${selected ? ' selected' : ''}" data-pick-model="${escapeHtml(m.id)}">
              <span class="chart-label">${escapeHtml(m.displayName)}<small>${escapeHtml(m.providerName)}</small></span>
              <span class="chart-track"><span class="chart-fill" style="display:block;transform:scaleX(${scale.toFixed(4)})"></span></span>
              <span class="chart-val">${fmtUsd(monthly)}/mo</span>
            </button>`;
          })
          .join('');

        liveChart.querySelectorAll('[data-pick-model]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const id = btn.getAttribute('data-pick-model');
            if (!id) return;
            if (providerSelect) providerSelect.value = '';
            populateModelOptions('', id);
            render();
          });
        });
      }

      lastSnapshot = { model, budgetModel, cost, hybridMonthly, hybridSaved, hybridSavedPct, alts, tokens };
      syncUrl();
    }

    // Bind events
    document.querySelectorAll('[data-mode]').forEach((tab) => {
      tab.addEventListener('click', () => {
        state.mode = tab.getAttribute('data-mode');
        state.preset = '';
        syncInputsFromState();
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
        syncInputsFromState();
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

    if (turnsNum) {
      turnsNum.addEventListener('input', () => {
        state.turns = Math.max(1, Number(turnsNum.value) || 1);
        state.preset = '';
        render();
      });
    }
    if (stepsNum) {
      stepsNum.addEventListener('input', () => {
        state.steps = Math.max(1, Number(stepsNum.value) || 1);
        state.preset = '';
        render();
      });
    }
    if (stepAddNum) {
      stepAddNum.addEventListener('input', () => {
        state.stepAdd = Math.max(0, Number(stepAddNum.value) || 0);
        state.preset = '';
        render();
      });
    }
    if (cacheRange) {
      cacheRange.addEventListener('input', () => {
        state.cachePct = Number(cacheRange.value) || 0;
        if (cacheLabel) cacheLabel.textContent = `${state.cachePct}%`;
        state.preset = '';
        render();
      });
    }
    if (providerSelect) {
      providerSelect.addEventListener('change', () => {
        populateModelOptions(providerSelect.value, state.modelId);
        render();
      });
    }
    modelSelect.addEventListener('change', () => {
      state.modelId = modelSelect.value;
      render();
    });
    if (routerSelect) {
      routerSelect.addEventListener('change', () => {
        state.routerModelId = routerSelect.value;
        render();
      });
    }
    if (routerPctRange) {
      routerPctRange.addEventListener('input', () => {
        state.routerPct = Number(routerPctRange.value) || 0;
        if (routerPctLabel) routerPctLabel.textContent = `${state.routerPct}%`;
        render();
      });
    }
    if (promptBox) {
      promptBox.addEventListener('input', () => {
        const est = estimateTokens(promptBox.value);
        if (promptEstimate) {
          promptEstimate.textContent =
            est > 0 ? `Estimated ~${est.toLocaleString('en-US')} input tokens` : 'Paste text to auto-fill input tokens';
        }
        if (est > 0) {
          state.inTok = est;
          if (inputNum) inputNum.value = est;
          if (inputRange) inputRange.value = Math.min(Number(inputRange.max), est);
          render();
        }
      });
    }

    // Utility buttons
    if (copyLinkBtn) {
      copyLinkBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(window.location.href);
          flashButton(copyLinkBtn, 'Copied');
        } catch {
          flashButton(copyLinkBtn, 'Copy failed');
        }
      });
    }

    if (copyMdBtn) {
      copyMdBtn.addEventListener('click', async () => {
        if (!lastSnapshot) return;
        const { model, cost, hybridMonthly, hybridSavedPct, budgetModel, alts } = lastSnapshot;
        const lines = [
          `### AI API Cost Estimate (${model.providerName} ${model.displayName})`,
          `- **Mode:** ${state.mode} | **Daily units:** ${state.reqs} | **Cache hit:** ${state.cachePct}%`,
          `- **Monthly:** ${fmtUsd(cost.monthly)} | **Annual:** ${fmtUsd(cost.annual, 0)}`,
          `- **Hybrid (${state.routerPct}% → ${budgetModel.displayName}):** ${fmtUsd(hybridMonthly)}/mo (save ${hybridSavedPct}%)`,
          '',
          '| Alternative | Monthly | Context |',
          '| --- | ---: | ---: |',
          ...alts.map((a) => `| ${a.model.providerName}: ${a.model.displayName} | ${fmtUsd(a.cost.monthly)} | ${fmtCtx(a.model.contextLength)} |`),
          '',
          `Generated with TokenCost: ${window.location.href}`,
        ];
        try {
          await navigator.clipboard.writeText(lines.join('\n'));
          flashButton(copyMdBtn, 'Copied');
        } catch {
          flashButton(copyMdBtn, 'Copy failed');
        }
      });
    }

    if (exportCsvBtn) {
      exportCsvBtn.addEventListener('click', () => {
        if (!lastSnapshot) return;
        const { tokens } = lastSnapshot;
        const rows = [['Model', 'Provider', 'Input/1M', 'Output/1M', 'Context', 'Monthly USD', 'Annual USD']];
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
        flashButton(exportCsvBtn, 'Exported');
      });
    }

    syncInputsFromState();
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
      const providers = [...new Map(models.map((m) => [m.provider, m.providerName])).entries()].sort((a, b) =>
        a[1].localeCompare(b[1])
      );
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
          if (q && !`${m.id} ${m.name} ${m.providerName}`.toLowerCase().includes(q)) return false;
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
          const nameCell = link ? `<a href="${link}">${escapeHtml(m.displayName)}</a>` : escapeHtml(m.displayName);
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
    initThemeToggle();
    initKeyboardShortcuts();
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
