function estimateTokens(text) {
  if (!text) return 0;
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const cjk = (trimmed.match(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g) || []).length;
  const rest = trimmed.length - cjk;
  return Math.max(1, Math.ceil(rest / 4 + cjk * 1.2));
}

function formatBadge(count) {
  if (count <= 0) return '';
  if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
  if (count >= 1000) return `${(count / 1000).toFixed(count >= 10000 ? 0 : 1)}K`;
  return String(count);
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'tokencost-estimate',
    title: 'Estimate AI Token Cost',
    contexts: ['selection'],
  });
});

chrome.contextMenus.onClicked.addListener((info) => {
  if (info.menuItemId !== 'tokencost-estimate' || !info.selectionText) return;
  const text = info.selectionText;
  const tokens = estimateTokens(text);
  chrome.storage.local.set({ lastSelection: text, lastTokens: tokens, updatedAt: Date.now() });
  chrome.action.setBadgeBackgroundColor({ color: '#0f766e' });
  chrome.action.setBadgeText({ text: formatBadge(tokens) });
});
