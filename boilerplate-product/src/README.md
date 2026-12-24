# Zero-Cost Programmatic SEO Auto-Site Boilerplate

Launch a daily auto-updating directory and `A vs B` comparison website on **GitHub Pages** with **zero npm dependencies** and **$0 hosting cost**.

## Quick Start (10 Minutes)

1. Edit `config/site.json` — set your `siteName`, `baseUrl`, `affiliates`, and `productBanner`.
2. Edit `data/items.json` (or point `DATA_FEED_URL` in `scripts/fetch-data.mjs` at any public JSON API).
3. Test locally:
   ```bash
   npm run build
   npm run verify
   ```
4. Push to a public GitHub repository.
5. In GitHub **Settings → Pages → Source**, choose **GitHub Actions**.
6. Every day at 06:00 UTC, `.github/workflows/daily-deploy.yml` fetches fresh data, rebuilds every item page, every `A vs B` comparison page, `sitemap.xml`, verifies output, and deploys live.

## Monetization Built In

- **Affiliate links:** controlled from `config/site.json`
- **Digital product banner:** Gumroad / Lemon Squeezy URL in one field
- **Ad slot toggle:** flip `ads.enabled` to `true` once traffic arrives

## License

Single-owner commercial use allowed. Build unlimited sites for yourself or clients. Do not resell this boilerplate as a competing template.
