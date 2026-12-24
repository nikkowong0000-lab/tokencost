#!/usr/bin/env node
/**
 * AI API Budget Guard — Zero-Dependency Spend Monitor & Webhook Alerter
 *
 * Checks daily/monthly LLM API spend against USD thresholds using either:
 *   1. OpenRouter API key usage endpoint (set OPENROUTER_API_KEY)
 *   2. A local CSV or JSON usage log (--log ./usage.csv or ./usage.json)
 *   3. Built-in sample data (--dry-run)
 *
 * Sends alerts to Slack, Discord, or any generic JSON webhook when spend
 * exceeds configured warning or hard-limit thresholds.
 *
 * Usage:
 *   node budget-guard.mjs --dry-run
 *   OPENROUTER_API_KEY=sk-or-... DAILY_LIMIT=5 MONTHLY_LIMIT=100 node budget-guard.mjs
 *   node budget-guard.mjs --log ./sample-usage.csv --monthly-limit 50 --webhook https://...
 */

import fs from 'node:fs/promises';
import path from 'node:path';

function parseArgs(argv) {
  const opts = {
    dryRun: false,
    log: process.env.USAGE_LOG || '',
    dailyLimit: Number(process.env.DAILY_LIMIT || 5),
    monthlyLimit: Number(process.env.MONTHLY_LIMIT || 100),
    warnRatio: Number(process.env.WARN_RATIO || 0.8),
    webhook: process.env.ALERT_WEBHOOK_URL || '',
    json: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--dry-run') opts.dryRun = true;
    else if (arg === '--json') opts.json = true;
    else if (arg === '--log' && argv[i + 1]) opts.log = argv[++i];
    else if (arg === '--daily-limit' && argv[i + 1]) opts.dailyLimit = Number(argv[++i]);
    else if (arg === '--monthly-limit' && argv[i + 1]) opts.monthlyLimit = Number(argv[++i]);
    else if (arg === '--warn-ratio' && argv[i + 1]) opts.warnRatio = Number(argv[++i]);
    else if (arg === '--webhook' && argv[i + 1]) opts.webhook = argv[++i];
  }

  return opts;
}

function fmtUsd(value) {
  return `$${Number(value || 0).toFixed(2)}`;
}

async function fetchOpenRouterSpend(apiKey) {
  const res = await fetch('https://openrouter.ai/api/v1/auth/key', {
    headers: { Authorization: `Bearer ${apiKey}` },
  });
  if (!res.ok) {
    throw new Error(`OpenRouter key check failed: HTTP ${res.status}`);
  }
  const body = await res.json();
  const data = body?.data || {};
  return {
    source: 'OpenRouter API (/api/v1/auth/key)',
    dailySpend: Number(data.usage_daily || 0),
    weeklySpend: Number(data.usage_weekly || 0),
    monthlySpend: Number(data.usage_monthly ?? data.usage ?? 0),
    totalSpend: Number(data.usage || 0),
    keyLimit: data.limit !== null && data.limit !== undefined ? Number(data.limit) : null,
  };
}

async function readLocalLogSpend(logPath) {
  const resolved = path.resolve(logPath);
  const raw = await fs.readFile(resolved, 'utf8');
  const today = new Date().toISOString().slice(0, 10);
  const monthPrefix = today.slice(0, 7);

  let rows = [];
  if (resolved.endsWith('.json')) {
    const parsed = JSON.parse(raw);
    rows = Array.isArray(parsed) ? parsed : (parsed.records || parsed.usage || []);
  } else {
    const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) {
      return { source: resolved, dailySpend: 0, monthlySpend: 0, totalSpend: 0, rows: 0 };
    }
    const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
    const dateIdx = headers.findIndex((h) => h === 'date' || h === 'timestamp' || h === 'day');
    const costIdx = headers.findIndex((h) => h === 'cost_usd' || h === 'cost' || h === 'usd');
    if (dateIdx === -1 || costIdx === -1) {
      throw new Error('CSV must include date (or timestamp) and cost_usd (or cost) columns.');
    }
    rows = lines.slice(1).map((line) => {
      const cols = line.split(',');
      return { date: (cols[dateIdx] || '').trim(), cost_usd: Number(cols[costIdx] || 0) };
    });
  }

  let dailySpend = 0;
  let monthlySpend = 0;
  let totalSpend = 0;
  for (const row of rows) {
    const dateStr = String(row.date || row.timestamp || row.day || '');
    const cost = Number(row.cost_usd ?? row.cost ?? row.usd ?? 0);
    if (!Number.isFinite(cost) || cost < 0) continue;
    totalSpend += cost;
    if (dateStr.startsWith(monthPrefix)) monthlySpend += cost;
    if (dateStr.startsWith(today)) dailySpend += cost;
  }

  return {
    source: `Local log (${path.basename(resolved)})`,
    dailySpend,
    monthlySpend,
    totalSpend,
    rows: rows.length,
  };
}

function evaluateStatus(spend, opts) {
  const dailyPct = opts.dailyLimit > 0 ? spend.dailySpend / opts.dailyLimit : 0;
  const monthlyPct = opts.monthlyLimit > 0 ? spend.monthlySpend / opts.monthlyLimit : 0;
  const rank = { OK: 0, WARNING: 1, AT_LIMIT: 2, CRITICAL: 3 };
  let level = 'OK';
  const elevate = (next) => {
    if (rank[next] > rank[level]) level = next;
  };
  const findings = [];

  if (spend.dailySpend > opts.dailyLimit + 1e-6) {
    elevate('CRITICAL');
    const over = spend.dailySpend - opts.dailyLimit;
    findings.push(`Daily spend ${fmtUsd(spend.dailySpend)} exceeded limit ${fmtUsd(opts.dailyLimit)} by ${fmtUsd(over)}`);
  } else if (Math.abs(spend.dailySpend - opts.dailyLimit) <= 1e-6) {
    elevate('AT_LIMIT');
    findings.push(`Daily spend ${fmtUsd(spend.dailySpend)} reached limit ${fmtUsd(opts.dailyLimit)} (100%)`);
  } else if (dailyPct >= opts.warnRatio) {
    elevate('WARNING');
    findings.push(`Daily spend ${fmtUsd(spend.dailySpend)} reached ${(dailyPct * 100).toFixed(0)}% of ${fmtUsd(opts.dailyLimit)}`);
  }

  if (spend.monthlySpend > opts.monthlyLimit + 1e-6) {
    elevate('CRITICAL');
    const over = spend.monthlySpend - opts.monthlyLimit;
    findings.push(`Monthly spend ${fmtUsd(spend.monthlySpend)} exceeded limit ${fmtUsd(opts.monthlyLimit)} by ${fmtUsd(over)}`);
  } else if (Math.abs(spend.monthlySpend - opts.monthlyLimit) <= 1e-6) {
    elevate('AT_LIMIT');
    findings.push(`Monthly spend ${fmtUsd(spend.monthlySpend)} reached limit ${fmtUsd(opts.monthlyLimit)} (100%)`);
  } else if (monthlyPct >= opts.warnRatio) {
    elevate('WARNING');
    findings.push(`Monthly spend ${fmtUsd(spend.monthlySpend)} reached ${(monthlyPct * 100).toFixed(0)}% of ${fmtUsd(opts.monthlyLimit)}`);
  }

  return {
    level,
    dailyPct: Number((dailyPct * 100).toFixed(1)),
    monthlyPct: Number((monthlyPct * 100).toFixed(1)),
    findings,
  };
}

async function sendWebhook(webhookUrl, text, report) {
  // Works with Slack ({text}), Discord ({content}), and generic JSON receivers
  const payload = webhookUrl.includes('discord.com/api/webhooks')
    ? { content: text }
    : { text, report };

  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`Webhook delivery failed: HTTP ${res.status}`);
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  let spend;

  if (opts.dryRun) {
    spend = {
      source: 'Dry-run sample data',
      dailySpend: 4.35,
      monthlySpend: 68.4,
      totalSpend: 142.15,
    };
  } else if (opts.log) {
    spend = await readLocalLogSpend(opts.log);
  } else if (process.env.OPENROUTER_API_KEY) {
    spend = await fetchOpenRouterSpend(process.env.OPENROUTER_API_KEY);
  } else {
    throw new Error('Provide --dry-run, --log <path>, or set OPENROUTER_API_KEY.');
  }

  const evaluation = evaluateStatus(spend, opts);
  const report = {
    checkedAt: new Date().toISOString(),
    status: evaluation.level,
    source: spend.source,
    dailySpend: Number(spend.dailySpend.toFixed(4)),
    dailyLimit: opts.dailyLimit,
    dailyPercent: evaluation.dailyPct,
    monthlySpend: Number(spend.monthlySpend.toFixed(4)),
    monthlyLimit: opts.monthlyLimit,
    monthlyPercent: evaluation.monthlyPct,
    findings: evaluation.findings,
  };

  const summary = [
    `[AI API Budget Guard] Status: ${report.status}`,
    `Source: ${report.source}`,
    `Daily:   ${fmtUsd(report.dailySpend)} / ${fmtUsd(report.dailyLimit)} (${report.dailyPercent}%)`,
    `Monthly: ${fmtUsd(report.monthlySpend)} / ${fmtUsd(report.monthlyLimit)} (${report.monthlyPercent}%)`,
    ...(report.findings.length ? ['Alerts:', ...report.findings.map((f) => `  - ${f}`)] : ['Alerts: None']),
  ].join('\n');

  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(summary);
  }

  if (opts.webhook && report.status !== 'OK' && !opts.dryRun) {
    await sendWebhook(opts.webhook, summary, report);
    console.log('Webhook alert sent.');
  }

  if (report.status === 'CRITICAL' && !opts.dryRun) {
    process.exit(2);
  }
}

main().catch((err) => {
  console.error(`[AI API Budget Guard] Error: ${err.message}`);
  process.exit(1);
});
