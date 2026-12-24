# Gumroad Product Listing (Ready to Paste)

- **Product Name:** AI API Budget Guard Kit — Automated LLM Spend Alerts & Cost Planner
- **Price:** $12 (one-time purchase)
- **File to Upload:** `toolkit-product/tokencost-budget-guard.zip`
- **Tags:** `ai`, `llm`, `api`, `cost-tracking`, `github-actions`, `developer-tools`, `nodejs`
- **URL Slug Suggestion:** `ai-api-budget-guard-kit`

## Short Summary (for Gumroad card)

Stop waking up to surprise LLM API bills. A zero-dependency Node.js budget monitor, Slack/Discord webhook alerter, GitHub Actions daily cron workflow, and multi-model cost planner spreadsheet.

## Full Description

Most teams only discover a runaway prompt loop after the invoice hits their card.

**AI API Budget Guard Kit** gives you a lightweight, self-hosted safety net in 5 minutes — no SaaS subscription, no database, and zero npm dependencies.

### What You Get

1. **`budget-guard.mjs` (Node.js 20+, zero dependencies)**
   - Checks daily and monthly spend via OpenRouter's usage API or any local CSV/JSON usage log
   - Configurable warning ratio (default 80%) and hard limits (daily & monthly USD)
   - Posts formatted alerts directly to Slack, Discord, or any JSON webhook
   - Includes `--dry-run` and `--json` flags for quick testing and CI pipelines

2. **`daily-budget-check.yml` (GitHub Actions workflow)**
   - Runs automatically every morning on GitHub's free runner tier
   - Never exposes your keys — reads `OPENROUTER_API_KEY` and `ALERT_WEBHOOK_URL` from repo secrets

3. **`cost-planner-template.csv` (Google Sheets / Excel)**
   - Pre-built formulas comparing Flagship, Balanced, Budget, and Open-Weight model tiers
   - Instantly projects Daily, Monthly, and Annual spend from your real token averages

4. **Clear setup guide (`README.md`)**

### Requirements

- Node.js 20+ (built-in `fetch`, zero installs)
- Optional: GitHub account for free daily automation

One-time $12 purchase. Use it across your personal and team projects.
