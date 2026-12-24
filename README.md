# TokenCost

[Calculate AI API costs](https://nikkowong0000-lab.github.io/tokencost/) with a model and token counts, or [review actual spend](https://nikkowong0000-lab.github.io/tokencost/api-budget-calculator/) using a local CSV. The spend calculator runs in your browser. Keep keys and prompts out of the file.

## Try a $100 monthly budget

Pick February 15, 2024 and paste this example into the [free budget calculator](https://nikkowong0000-lab.github.io/tokencost/api-budget-calculator/).

```csv
date,project,cost_usd
2024-02-01,Search,52
2024-02-12,Support,12
2024-02-15,Search,4.35
```

Check the output against these figures. Search accounts for $56.35 out of $68.35. Dividing the remaining $31.65 by 14 days gives a daily allowance of $2.26 rounded down. Change the daily alert to $4 and check the critical status.

[Shorten a prompt](https://nikkowong0000-lab.github.io/tokencost/trimmer/) or [simulate a budget alert](https://nikkowong0000-lab.github.io/tokencost/toolkit/). I also sell [Budget Guard for $12](https://nikkowong.gumroad.com/l/budget-guard-kit?utm_source=github&utm_medium=referral&utm_campaign=readme) for developers who want scheduled checks, an offline dashboard and webhook alerts.

## Build locally

With Node.js 22 and the bundled pricing snapshot, run npm run build followed by npm run verify. Serve dist under /tokencost/ to match the configured project URL.
