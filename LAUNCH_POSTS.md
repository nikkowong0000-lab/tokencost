# TokenCost Launch Distribution Kit (Copy & Paste)

Ready-to-post launch copy for bringing the first wave of organic developer traffic to `https://nikkowong0000-lab.github.io/tokencost/`.

---

## 1. Show HN (Hacker News)

- **Title:** `Show HN: TokenCost – Free LLM API cost workbench with agent-loop & routing math`
- **URL:** `https://nikkowong0000-lab.github.io/tokencost/`
- **First comment:**
  > I built a zero-dependency static calculator that pulls live model pricing from OpenRouter's public catalog every day (480 models across 65 providers).
  >
  > Most token calculators only multiply `tokens * price`. What I actually needed when budgeting coding agents was:
  > - Multi-turn chat and Agent-loop cumulative context growth (with context-window overflow warnings per step)
  > - Prompt cache hit-rate math showing the *actual* cached share and cache-read rate
  > - Hybrid model routing (e.g., routing 75% of traffic to a cheaper model and seeing the exact signed delta)
  > - Shareable URLs (no prompt text ever leaves your browser)
  >
  > Example pre-filled 6-step Agent estimate:
  > https://nikkowong0000-lab.github.io/tokencost/?m=deepseek%2Fdeepseek-v4.1-flash-1214&mode=agent&inTok=4400&outTok=300&reqs=5000&steps=6&stepAdd=800&rm=openai%2Fgpt-6-luna-pro&routerPct=75
  >
  > Feedback on the math or UX is welcome.

---

## 2. Reddit (`r/SideProject`, `r/LocalLLaMA`, `r/AI_Agents`)

- **Title:** `I built a free, no-signup AI API cost calculator that simulates multi-step agent loops & warns when you exceed context limits`
- **Body:**
  > Most LLM calculators just multiply input/output tokens once. When you actually run an agent loop (6–20 tool calls), context compounds fast — and it's easy to blow past a model's context limit or underestimate cache behavior.
  >
  > So I built **TokenCost**: https://nikkowong0000-lab.github.io/tokencost/
  >
  > - 480 live models synced daily from OpenRouter (no account required)
  > - Simple 3-control default view + expandable **Agent Loop / Multi-Turn Chat / Cache** settings
  > - Step-by-step cost breakdown + exact step number where context overflows
  > - **Hybrid Model Router** (shows whether splitting traffic actually saves money *or* costs more)
  > - EN / 繁中 toggle + USD / TWD / EUR / JPY conversion
  > - Built-in Prompt Trimmer + free Chrome extension
  >
  > Runs 100% client-side. Happy to take feature requests or fix any pricing edge cases.

---

## 3. X / Twitter

**Post:**
> Most AI API cost calculators lie to you on agent workloads.
>
> They multiply tokens × price once and ignore compounding tool history, cache read rules, and context limits.
>
> I built a free zero-signup workbench covering 480 live models:
> https://nikkowong0000-lab.github.io/tokencost/

**Reply:**
> Live 6-step Agent example (shows exact per-step breakdown & signed routing delta):
> https://nikkowong0000-lab.github.io/tokencost/?m=deepseek%2Fdeepseek-v4.1-flash-1214&mode=agent&inTok=4400&outTok=300&reqs=5000&steps=6&stepAdd=800&rm=openai%2Fgpt-6-luna-pro&routerPct=75

---

## 4. AlternativeTo / SaaSHub Listing

- **Tagline:** Free AI API cost calculator with agent-loop simulation, hybrid routing, and live daily pricing for 480+ LLMs.
- **Category:** Developer Tools / AI Utilities
- **Pricing:** Free (optional downloadable automation kit)
- **URL:** `https://nikkowong0000-lab.github.io/tokencost/`
