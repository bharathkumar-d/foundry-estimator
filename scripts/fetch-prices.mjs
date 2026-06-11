// Fetches current Azure OpenAI / agent-tool retail prices from the public
// Azure Retail Prices API. Used to refresh the curated catalog in
// src/data/pricing.ts (manual review required — meter names are not stable).
//
// Usage: node scripts/fetch-prices.mjs [meter-substring]
//   node scripts/fetch-prices.mjs gpt-5
//   node scripts/fetch-prices.mjs              -> dumps all meters to scripts/prices-dump.json

import { writeFileSync } from 'node:fs'

const BASE = "https://prices.azure.com/api/retail/prices?currencyCode='USD'&$filter=" +
  encodeURIComponent("productName eq 'Azure OpenAI' and armRegionName eq 'eastus2'")

async function fetchAll() {
  const items = []
  let url = BASE
  while (url) {
    const res = await fetch(url)
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`)
    const page = await res.json()
    items.push(...page.Items)
    url = page.NextPageLink
  }
  return items
}

const filter = process.argv[2]?.toLowerCase()
const items = await fetchAll()
const slim = items
  .map(i => ({
    meter: i.meterName,
    sku: i.skuName,
    price: i.retailPrice,
    unit: i.unitOfMeasure,
    region: i.armRegionName,
    type: i.type,
  }))
  .filter(i => i.type === 'Consumption')
  .sort((a, b) => a.meter.localeCompare(b.meter))

const out = filter ? slim.filter(i => i.meter.toLowerCase().includes(filter)) : slim
if (filter) {
  console.table(out)
} else {
  writeFileSync(new URL('./prices-dump.json', import.meta.url), JSON.stringify(out, null, 2))
  console.log(`Wrote ${out.length} meters to scripts/prices-dump.json`)
}
