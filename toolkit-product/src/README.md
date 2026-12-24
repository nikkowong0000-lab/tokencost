# AI API Budget Guard Kit

Stop surprise LLM API bills with a zero-dependency spend monitor, daily GitHub Actions alert workflow, and multi-model cost planner spreadsheet.

## What's Included

- `budget-guard.mjs` — Zero-dependency Node.js 20+ CLI that checks daily and monthly spend via OpenRouter's key usage API or any local CSV/JSON log, then posts alerts to Slack, Discord, or generic webhooks.
- `cost-planner-template.csv` — Ready-to-open spreadsheet (Google Sheets / Excel / LibreOffice) with live formulas for projecting daily, monthly, and annual costs across models.
- `daily-budget-check.yml` — Drop-in GitHub Actions workflow to run checks automatically every morning on a free runner.

## Quick Start

1. Test locally with sample data:
   ```bash
   node budget-guard.mjs --dry-run
   ```

2. Monitor an OpenRouter API key:
   ```bash
   OPENROUTER_API_KEY=sk-or-... DAILY_LIMIT=5 MONTHLY_LIMIT=100 node budget-guard.mjs
   ```

3. Monitor a local CSV log (`date,cost_usd`):
   ```bash
   node budget-guard.mjs --log ./my-usage.csv --daily-limit 5 --monthly-limit 100
   ```

4. Enable Slack or Discord alerts:
   ```bash
   ALERT_WEBHOOK_URL=https://hooks.slack.com/services/... \
   OPENROUTER_API_KEY=sk-or-... \
   node budget-guard.mjs
   ```

## Automate on GitHub Actions (Free)

1. Copy `budget-guard.mjs` into your repo root.
2. Copy `daily-budget-check.yml` into `.github/workflows/daily-budget-check.yml`.
3. Add repository secrets under **Settings > Secrets and variables > Actions**:
   - `OPENROUTER_API_KEY`
   - `ALERT_WEBHOOK_URL` (optional Slack/Discord webhook)
4. Trigger manually once from the **Actions** tab to verify.

## Exit Codes

- `0` — Spend is OK or WARNING (webhook still fires on WARNING).
- `2` — Spend reached CRITICAL (100%+ of daily or monthly limit).
- `1` — Configuration or network error.

## License

Single-user / single-team commercial use permitted. Do not redistribute or resell this kit as a standalone product.
