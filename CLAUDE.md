# Foundry Agent Cost Estimator

Unofficial cost estimator for Microsoft Foundry (Azure AI Foundry) agents.
React 19 + Vite + TypeScript + Tailwind v4 static SPA. No backend.

## Commands

- `npm run dev` — dev server (port 5173)
- `npm test` — vitest unit tests for the calculator engine (must pass; CI blocks deploy on failure)
- `npm run build` — typecheck + production build to `dist/`

## Deployment

Auto-deploys to GitHub Pages on every push to `master` via
`.github/workflows/deploy.yml` → https://bharathkumar-d.github.io/foundry-estimator/

## Architecture

- `src/data/pricing.ts` — curated pricing catalog (models × deployment types, tool rates,
  service catalog). Bump `PRICING_LAST_UPDATED` whenever rates change.
- `src/data/presets.ts` — agent workload templates; built via `make()` on top of `AGENT_DEFAULTS`.
- `src/lib/calculator.ts` — pure cost engine: `AgentConfig + ToolRates + overrides → CostLine[]`.
  All estimation math lives here and is unit-tested against hand-computed examples in
  `calculator.test.ts`. Keep it free of DOM/React imports.
- `src/lib/normalize.ts` — `AGENT_DEFAULTS` + scenario migration. Any new `AgentConfig` field
  MUST get a default here so old share links keep decoding (there's a regression test for this).
- `src/lib/share.ts` — scenario ↔ URL-hash encoding (lz-string).
- `src/components/` — AgentCard (config), ServicesPanel, RateEditor, ResultsPanel (sticky right column).

## Updating prices

`node scripts/fetch-prices.mjs [substring]` queries the public Azure Retail Prices API
(`productName eq 'Azure OpenAI'` / `'Azure OpenAI GPT5'`, region eastus2). Meter names are
cryptic and case-sensitive; review manually before editing the catalog. Partner models
(Claude/Grok/Llama/…) are Marketplace-billed and NOT in that API — update from the Azure
pricing pages instead.

## Conventions

- USD is the base currency everywhere; display conversion happens only in `formatMoney`.
- Costs are monthly. 1 month = 30.4 days for per-day meters.
- Every billable assumption (e.g. memory's 70/30 input/output split) is a named constant
  with a comment and a pinning unit test.
