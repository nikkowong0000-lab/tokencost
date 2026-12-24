# Chrome Web Store Listing (Ready to Paste)

- **Name:** TokenCost — Live AI Token Counter & API Cost Estimator
- **Short Description (max 132 chars):** Highlight any text or paste a prompt to estimate tokens and compare API costs across leading LLMs — 100% locally.
- **Category:** Developer Tools
- **Package to Upload:** `chrome-extension/tokencost-chrome-extension.zip`
- **One-Time Developer Registration Fee:** $5 USD (Chrome Web Store)
- **Website / Support URL:** `https://nikkowong0000-lab.github.io/tokencost/`

## Detailed Description

Stop guessing how many tokens a prompt or webpage snippet will cost.

**TokenCost** runs 100% locally in your browser with zero tracking, zero API keys, and zero external requests:

- **Right-click estimator:** Highlight text on any page → right-click → **Estimate AI Token Cost** to see the token count directly on the extension badge.
- **Instant multi-model pricing:** Compare per-call and 10K-call costs across OpenAI, Anthropic, Google, DeepSeek, xAI, and Qwen.
- **CJK-aware counting:** Handles English, code, and Chinese/Japanese/Korean text cleanly.
- **Light & dark mode:** Follows your system theme automatically.

Need multi-turn chat simulation, agent loop projections, hybrid model routing, or CSV/Markdown exports? Click **Full Workbench** inside the popup.

## Privacy Justification (for Chrome Web Store review)

- `contextMenus`: Adds one right-click menu item ("Estimate AI Token Cost") on selected text.
- `storage`: Stores only the user's most recently highlighted snippet locally (`chrome.storage.local`) so it appears when opening the popup. No data is transmitted off the device.
- No remote code, no analytics, no cookies, no user accounts.
