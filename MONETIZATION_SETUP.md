# TokenCost 一次性變現設定清單（約 15 分鐘）

網站已全自動部署在 GitHub Pages，每日自動抓最新價格並重建 SEO 頁面。
以下 4 步是你唯一需要做的手動設定（全部都集中在 [`config/monetization.json`](config/monetization.json)）。

---

## 1. 上架 \$12 數位工具包（Gumroad）

1. 到 [Gumroad](https://gumroad.com/) 註冊並完成收款綁定（PayPal / 銀行帳戶）。
2. 新增商品，內容直接複製 [`toolkit-product/GUMROAD_LISTING.md`](toolkit-product/GUMROAD_LISTING.md)。
3. 上傳檔案：`toolkit-product/tokencost-budget-guard.zip`。
4. 取得商品網址後，更新 `config/monetization.json`：
   ```json
   "toolkit": {
     "checkoutUrl": "https://你的帳號.gumroad.com/l/ai-api-budget-guard-kit",
     "status": "live"
   }
   ```

## 2. 替換聯盟分潤連結（Affiliate）

申請以下任 1–2 個開發者高佣金聯盟：
- **OpenRouter**：https://openrouter.ai/（若有推薦連結可直接替換）
- **RunPod**：https://www.runpod.io/（GPU 雲端聯盟）
- **DigitalOcean**：https://www.digitalocean.com/referral-program（每成交一戶常有 \$25+ 獎勵）

把核准的推廣網址貼進 `config/monetization.json` 的 `affiliates[].url`，並將 `"placeholder": false`。

## 3. 提交 Sitemap 給搜尋引擎（關鍵流量來源）

1. **Google Search Console**：新增網址前綴 `https://nikkowong0000-lab.github.io/tokencost/` → 提交 sitemap：
   `https://nikkowong0000-lab.github.io/tokencost/sitemap.xml`
2. **Bing Webmaster Tools**：直接從 GSC 一鍵匯入即可。

## 4. 啟用每日雲端自動更新（10 秒）

目前本機 `gh` 權杖缺少 `workflow` 權限，因此工作流檔先放在 [`workflows/daily-update.yml`](workflows/daily-update.yml)，網站已透過 `gh-pages` 分支直接上線。

二選一即可開啟每天自動抓價更新：
1. **指令版**：本機執行 `gh auth refresh -s workflow` 完成授權後，將 `workflows/daily-update.yml` 複製到 `.github/workflows/daily-update.yml` 並 `git push`。
2. **網頁版**：在 GitHub Repo → **Add file → Create new file**，檔名填 `.github/workflows/daily-update.yml`，貼上 `workflows/daily-update.yml` 內容並 commit。

啟用後到 Repo **Settings → Pages → Build and deployment → Source** 改選 **GitHub Actions**，之後每天 UTC 06:00 會自動抓最新價格並重建部署。

## 5. （可選）流量起來後再做的升級

- **開啟廣告**：等每月自然流量達標後，申請 Google AdSense / EthicalAds，改 `config/monetization.json` 的 `ads.enabled` 為 `true` 並填入 `clientId` 與 `slotId`。
- **綁自有網域**：買一個便宜 `.com` / `.dev` 網域（約 \$10/年），在 GitHub Repo Pages 設定綁定並把 `baseUrl` 改成新網址即可。

修改 `config/monetization.json` 後 `git push` 到 `main`，GitHub Actions 會自動重新建置並上線。
