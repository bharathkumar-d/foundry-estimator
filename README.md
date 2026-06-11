# Microsoft Foundry Agent Cost Estimator

An unofficial, community-built cost estimator for agents running on **Microsoft Foundry Agent Service** (formerly Azure AI Foundry), inspired by the
[Copilot Studio estimator](https://microsoft.github.io/copilot-studio-estimator/) and the
[Azure pricing calculator](https://azure.microsoft.com/pricing/calculator/) — which has no entry for Foundry agents.

## What it estimates

| Category | Line items |
| --- | --- |
| **Model inference** | Input / cached-input / output tokens per model (GPT-5.x, GPT-4.x, o-series, Claude, Grok, Llama, Mistral, DeepSeek, Phi) × deployment type (Global, Data Zone, Regional, Batch), incl. long-context premium tiers |
| **Agent tools** | Code Interpreter sessions, File Search calls + vector storage, Grounding with Bing Search, Logic Apps connector actions |
| **Memory & workflows** | Long-term memory (chat + embedding tokens), connected agents / workflow steps via a model-calls-per-turn multiplier, evaluation/grader overhead |
| **Hosted runtime** | Bring-your-own-code agents: vCPU + GiB billed per active session-hour |
| **Supporting services** | Azure AI Search, Cosmos DB, Blob Storage, Container Apps, Log Analytics, API Management, custom items |

Features: multiple agents per scenario, user-driven or run-driven (headless/workflow) traffic modes,
workload presets, every rate editable, currency conversion, CSV export, and shareable URLs
(the whole configuration is compressed into the link hash; v1 links migrate automatically).

## Run it

```bash
npm install
npm run dev      # local dev server
npm test         # calculator unit tests
npm run build    # static production build in dist/
```

The build is fully static (relative base path) — deployable to GitHub Pages or any static host.

## Updating pricing

Rates live in [src/data/pricing.ts](src/data/pricing.ts) with a `PRICING_LAST_UPDATED` stamp.
To pull current list prices from the public Azure Retail Prices API:

```bash
node scripts/fetch-prices.mjs            # dump all Azure OpenAI meters to scripts/prices-dump.json
node scripts/fetch-prices.mjs gpt-5.4    # print meters matching a substring
```

Meter names are not stable, so review manually before editing the catalog.

## Disclaimer

Estimates use USD list prices and simplified usage models. Actual billing depends on your usage,
region, agreement, and current Microsoft pricing. Always validate against the
[official pricing pages](https://azure.microsoft.com/pricing/details/foundry-agent-service/).
