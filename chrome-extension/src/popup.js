function estimateTokens(text) {
  if (!text) return 0;
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const cjk = (trimmed.match(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g) || []).length;
  const rest = trimmed.length - cjk;
  return Math.max(1, Math.ceil(rest / 4 + cjk * 1.2));
}

function fmtUsd(value) {
  if (!Number.isFinite(value) || value === 0) return '$0.00';
  if (value < 0.001) return `$${value.toFixed(5)}`;
  if (value < 1) return `$${value.toFixed(4)}`;
  return `$${value.toFixed(2)}`;
}

async function init() {
  const inputEl = document.getElementById('prompt-input');
  const outEl = document.getElementById('out-tokens');
  const badgeEl = document.getElementById('token-count');
  const listEl = document.getElementById('cost-list');

  let rates = [];
  try {
    const res = await fetch(chrome.runtime.getURL('rates.json'));
    const data = await res.json();
    rates = Array.isArray(data.models) ? data.models : [];
  } catch {
    rates = [];
  }

  function render() {
    const inTok = estimateTokens(inputEl.value);
    const outTok = Math.max(0, Number(outEl.value) || 0);
    badgeEl.textContent = `${inTok.toLocaleString('en-US')} tokens`;

    const rows = rates
      .map((m) => {
        const perCall = (inTok / 1e6) * m.inputPer1M + (outTok / 1e6) * m.outputPer1M;
        return { m, perCall, per10k: perCall * 10000 };
      })
      .sort((a, b) => a.perCall - b.perCall);

    listEl.innerHTML = rows
      .map(
        ({ m, perCall, per10k }) => `<div class="row">
          <div class="row-name">
            <strong>${m.displayName}</strong>
            <span>${m.providerName}</span>
          </div>
          <div class="row-cost">
            <strong>${fmtUsd(perCall)} / call</strong>
            <span>${fmtUsd(per10k)} / 10K calls</span>
          </div>
        </div>`
      )
      .join('');
  }

  try {
    chrome.storage.local.get(['lastSelection'], (res) => {
      if (res && res.lastSelection) {
        inputEl.value = res.lastSelection;
      }
      render();
    });
  } catch {
    render();
  }

  inputEl.addEventListener('input', render);
  outEl.addEventListener('input', render);
}

init();
