import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_PATH = path.join(ROOT, 'data', 'models.json');
const API_URL = 'https://openrouter.ai/api/v1/models';

const MAJOR_PROVIDERS = [
  'openai',
  'anthropic',
  'google',
  'deepseek',
  'x-ai',
  'meta-llama',
  'mistralai',
  'qwen',
  'cohere',
  'amazon',
  'microsoft',
  'nvidia',
];

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function cleanDisplayName(rawName, id) {
  const name = String(rawName || id || '').trim();
  const stripped = name.replace(/^[A-Za-z0-9.\- ]+:\s*/, '').trim();
  return stripped || name;
}

function formatProvider(slug) {
  const map = {
    'openai': 'OpenAI',
    'anthropic': 'Anthropic',
    'google': 'Google',
    'deepseek': 'DeepSeek',
    'x-ai': 'xAI',
    'meta-llama': 'Meta',
    'mistralai': 'Mistral',
    'qwen': 'Qwen',
    'cohere': 'Cohere',
    'amazon': 'Amazon',
    'microsoft': 'Microsoft',
    'nvidia': 'NVIDIA',
    'perplexity': 'Perplexity',
    'moonshotai': 'Moonshot AI',
    'z-ai': 'Z.AI',
    'minimax': 'MiniMax',
    'tencent': 'Tencent',
    'bytedance': 'ByteDance',
  };
  if (map[slug]) return map[slug];
  return slug
    .split(/[-_]+/)
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ''))
    .join(' ');
}

function toFiniteNonNegative(val) {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) return null;
  return num;
}

function roundPrice(num) {
  if (num === 0) return 0;
  if (num < 0.01) return Number(num.toFixed(6));
  if (num < 1) return Number(num.toFixed(4));
  return Number(num.toFixed(2));
}

function assignTier(inputPer1M, outputPer1M, blendedPer1M) {
  if (inputPer1M === 0 && outputPer1M === 0) return 'free';
  if (blendedPer1M < 0.5) return 'budget';
  if (blendedPer1M < 4) return 'balanced';
  return 'flagship';
}

async function fetchJsonWithRetry(url, attempts = 2) {
  let lastError = null;
  for (let i = 1; i <= attempts; i++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'TokenCost-Updater/1.0 (+https://github.com/nikkowong0000-lab/tokencost)',
          'Accept': 'application/json',
        },
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status} ${res.statusText}`);
      }
      return await res.json();
    } catch (err) {
      lastError = err;
      if (i < attempts) {
        await new Promise((r) => setTimeout(r, 1000 * i));
      }
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError;
}

function normalizeModels(rawList) {
  const seenSlugs = new Set();
  const models = [];

  for (const item of rawList) {
    if (!item || typeof item.id !== 'string' || !item.pricing) continue;

    // Exclude pseudo-routing aliases or batch-only entries with invalid pricing
    const promptRate = toFiniteNonNegative(item.pricing.prompt);
    const completionRate = toFiniteNonNegative(item.pricing.completion);
    if (promptRate === null || completionRate === null) continue;

    const inputPer1M = roundPrice(promptRate * 1_000_000);
    const outputPer1M = roundPrice(completionRate * 1_000_000);
    const cacheReadRate = toFiniteNonNegative(item.pricing.input_cache_read);
    const cacheReadPer1M = cacheReadRate !== null ? roundPrice(cacheReadRate * 1_000_000) : null;
    const blendedPer1M = roundPrice((inputPer1M * 3 + outputPer1M) / 4);

    // Filter out extreme placeholder pricing (e.g. sentinel values)
    if (inputPer1M > 1000 || outputPer1M > 2000) continue;

    const providerSlug = item.id.includes('/') ? item.id.split('/')[0].toLowerCase() : 'other';
    const providerName = formatProvider(providerSlug);
    const fullName = String(item.name || item.id).trim();
    const displayName = cleanDisplayName(fullName, item.id);

    let baseSlug = slugify(item.id.replace('/', '-'));
    if (!baseSlug) continue;
    let slug = baseSlug;
    let counter = 2;
    while (seenSlugs.has(slug)) {
      slug = `${baseSlug}-${counter++}`;
    }
    seenSlugs.add(slug);

    const contextLength = Number.isFinite(Number(item.context_length))
      ? Number(item.context_length)
      : Number(item.top_provider?.context_length || 0);
    const maxOutput = Number.isFinite(Number(item.top_provider?.max_completion_tokens))
      ? Number(item.top_provider.max_completion_tokens)
      : 0;
    const modality = String(item.architecture?.modality || 'text->text');
    const isOpenWeight = Boolean(item.is_open_weight);
    const created = Number.isFinite(Number(item.created)) ? Number(item.created) : 0;
    const rawDesc = String(item.description || '').replace(/\s+/g, ' ').trim();
    const description = rawDesc.length > 220 ? `${rawDesc.slice(0, 217).trim()}...` : rawDesc;

    models.push({
      id: item.id,
      slug,
      name: fullName,
      displayName,
      provider: providerSlug,
      providerName,
      tier: assignTier(inputPer1M, outputPer1M, blendedPer1M),
      inputPer1M,
      outputPer1M,
      cacheReadPer1M,
      blendedPer1M,
      contextLength,
      maxOutput,
      modality,
      isOpenWeight,
      created,
      description,
    });
  }

  models.sort((a, b) => {
    const aMajor = MAJOR_PROVIDERS.indexOf(a.provider);
    const bMajor = MAJOR_PROVIDERS.indexOf(b.provider);
    const aRank = aMajor === -1 ? 999 : aMajor;
    const bRank = bMajor === -1 ? 999 : bMajor;
    if (aRank !== bRank) return aRank - bRank;
    if (b.created !== a.created) return b.created - a.created;
    return a.id.localeCompare(b.id);
  });

  return models;
}

async function main() {
  let payload;
  try {
    console.log(`Fetching live pricing from ${API_URL} ...`);
    const json = await fetchJsonWithRetry(API_URL, 2);
    const rawList = Array.isArray(json?.data) ? json.data : [];
    const models = normalizeModels(rawList);

    if (models.length < 20) {
      throw new Error(`Received too few valid models (${models.length})`);
    }

    const providerCounts = new Map();
    for (const m of models) {
      providerCounts.set(m.provider, (providerCounts.get(m.provider) || 0) + 1);
    }

    const providers = [...providerCounts.entries()]
      .map(([slug, count]) => ({ slug, name: formatProvider(slug), count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

    payload = {
      updatedAt: new Date().toISOString().slice(0, 10),
      source: API_URL,
      totalModels: models.length,
      providers,
      models,
    };

    await fs.mkdir(path.dirname(DATA_PATH), { recursive: true });
    await fs.writeFile(DATA_PATH, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
    console.log(`Saved ${models.length} models across ${providers.length} providers to data/models.json`);
  } catch (err) {
    console.warn(`Live fetch failed: ${err.message}`);
    try {
      const existing = await fs.readFile(DATA_PATH, 'utf8');
      const parsed = JSON.parse(existing);
      if (Array.isArray(parsed.models) && parsed.models.length >= 20) {
        console.warn(`Falling back to existing data/models.json (${parsed.models.length} models, updated ${parsed.updatedAt})`);
        return;
      }
    } catch {
      // No valid fallback exists
    }
    throw err;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
