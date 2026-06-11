// Curated pricing catalog for Microsoft Foundry agent cost estimation.
//
// Rates pulled from the Azure Retail Prices API (East US 2 / Global meters,
// productName 'Azure OpenAI' / 'Azure OpenAI GPT5') and the official pricing
// pages. All rates are USD list prices and editable in the UI — they are
// estimates only, not a quote.
//
// Refresh helper: node scripts/fetch-prices.mjs

export const PRICING_LAST_UPDATED = '2026-06-11'

export const PRICING_SOURCES = [
  { label: 'Foundry Agent Service pricing', url: 'https://azure.microsoft.com/pricing/details/foundry-agent-service/' },
  { label: 'Azure OpenAI pricing', url: 'https://azure.microsoft.com/pricing/details/azure-openai/' },
  { label: 'Azure Retail Prices API', url: 'https://learn.microsoft.com/rest/api/cost-management/retail-prices/azure-retail-prices' },
]

/** USD per 1M tokens */
export interface TokenRates {
  input: number
  cachedInput?: number
  output: number
}

export type DeploymentType = 'global' | 'dataZone' | 'regional' | 'globalBatch'

export const DEPLOYMENT_LABELS: Record<DeploymentType, string> = {
  global: 'Global Standard',
  dataZone: 'Data Zone Standard',
  regional: 'Regional Standard',
  globalBatch: 'Global Batch',
}

export interface ModelPricing {
  id: string
  name: string
  family: string
  deployments: Partial<Record<DeploymentType, TokenRates>>
  /** Premium tier applied when requests exceed the model's standard context window */
  longContext?: { thresholdK: number; rates: TokenRates }
  note?: string
}

// Per 1M tokens, USD. Data Zone ≈ 1.1× Global where published.
export const MODELS: ModelPricing[] = [
  {
    id: 'gpt-5.5', name: 'GPT-5.5', family: 'GPT-5.x',
    deployments: {
      global: { input: 5, cachedInput: 0.5, output: 30 },
      dataZone: { input: 5.5, cachedInput: 0.6, output: 33 },
      globalBatch: { input: 2.5, cachedInput: 0.25, output: 15 },
    },
    note: 'Short-context rates (≤ standard context window)',
  },
  {
    id: 'gpt-5.4', name: 'GPT-5.4', family: 'GPT-5.x',
    deployments: {
      global: { input: 2.5, cachedInput: 0.25, output: 15 },
      dataZone: { input: 3, cachedInput: 0.3, output: 16.5 },
      globalBatch: { input: 1.25, cachedInput: 0.13, output: 7.5 },
    },
  },
  {
    id: 'gpt-5.4-mini', name: 'GPT-5.4 mini', family: 'GPT-5.x',
    deployments: {
      global: { input: 0.75, cachedInput: 0.075, output: 4.5 },
      dataZone: { input: 0.9, cachedInput: 0.0825, output: 4.95 },
      globalBatch: { input: 0.375, cachedInput: 0.0375, output: 2.25 },
    },
  },
  {
    id: 'gpt-5.4-nano', name: 'GPT-5.4 nano', family: 'GPT-5.x',
    deployments: {
      global: { input: 0.2, cachedInput: 0.02, output: 1.25 },
      dataZone: { input: 0.22, cachedInput: 0.022, output: 1.375 },
      globalBatch: { input: 0.1, cachedInput: 0.01, output: 0.625 },
    },
  },
  {
    id: 'gpt-5.4-pro', name: 'GPT-5.4 pro', family: 'GPT-5.x',
    deployments: {
      global: { input: 30, output: 180 },
      dataZone: { input: 33, output: 198 },
      globalBatch: { input: 15, output: 90 },
    },
    note: 'Deep analytical workloads',
  },
  {
    id: 'gpt-5.2', name: 'GPT-5.2', family: 'GPT-5.x',
    deployments: {
      global: { input: 1.75, cachedInput: 0.175, output: 14 },
      dataZone: { input: 2.1, cachedInput: 0.21, output: 15.4 },
      globalBatch: { input: 0.875, cachedInput: 0.0875, output: 7 },
    },
  },
  {
    id: 'gpt-5.1', name: 'GPT-5.1', family: 'GPT-5.x',
    deployments: {
      global: { input: 1.25, cachedInput: 0.125, output: 10 },
      dataZone: { input: 1.5, cachedInput: 0.171875, output: 11 },
      globalBatch: { input: 0.625, cachedInput: 0.0625, output: 5 },
    },
  },
  {
    id: 'gpt-5', name: 'GPT-5', family: 'GPT-5.x',
    deployments: {
      global: { input: 1.25, cachedInput: 0.125, output: 10 },
      dataZone: { input: 1.375, cachedInput: 0.1375, output: 11 },
      globalBatch: { input: 0.625, cachedInput: 0.0625, output: 5 },
    },
  },
  {
    id: 'gpt-5-mini', name: 'GPT-5 mini', family: 'GPT-5.x',
    deployments: {
      global: { input: 0.25, cachedInput: 0.025, output: 2 },
      dataZone: { input: 0.275, cachedInput: 0.0275, output: 2.2 },
      globalBatch: { input: 0.125, cachedInput: 0.0125, output: 1 },
    },
  },
  {
    id: 'gpt-5-nano', name: 'GPT-5 nano', family: 'GPT-5.x',
    deployments: {
      global: { input: 0.05, cachedInput: 0.005, output: 0.4 },
      dataZone: { input: 0.055, cachedInput: 0.0055, output: 0.44 },
      globalBatch: { input: 0.025, cachedInput: 0.0025, output: 0.2 },
    },
  },
  {
    id: 'gpt-4.1', name: 'GPT-4.1', family: 'GPT-4.x',
    deployments: {
      global: { input: 2, cachedInput: 0.5, output: 8 },
      regional: { input: 2.2, cachedInput: 0.55, output: 8.8 },
    },
  },
  {
    id: 'gpt-4.1-mini', name: 'GPT-4.1 mini', family: 'GPT-4.x',
    deployments: {
      global: { input: 0.4, cachedInput: 0.1, output: 1.6 },
      regional: { input: 0.44, cachedInput: 0.11, output: 1.76 },
    },
  },
  {
    id: 'gpt-4.1-nano', name: 'GPT-4.1 nano', family: 'GPT-4.x',
    deployments: {
      global: { input: 0.1, cachedInput: 0.025, output: 0.4 },
      regional: { input: 0.11, cachedInput: 0.028, output: 0.44 },
    },
  },
  {
    id: 'gpt-4o', name: 'GPT-4o', family: 'GPT-4.x',
    deployments: {
      global: { input: 2.5, cachedInput: 1.25, output: 10 },
      regional: { input: 2.75, cachedInput: 1.375, output: 11 },
      globalBatch: { input: 1.25, output: 5 },
    },
  },
  {
    id: 'gpt-4o-mini', name: 'GPT-4o mini', family: 'GPT-4.x',
    deployments: {
      global: { input: 0.15, cachedInput: 0.075, output: 0.6 },
      regional: { input: 0.165, cachedInput: 0.083, output: 0.66 },
      globalBatch: { input: 0.075, output: 0.3 },
    },
  },
  {
    id: 'o3', name: 'o3 (reasoning)', family: 'o-series',
    deployments: {
      global: { input: 2, cachedInput: 0.5, output: 8 },
      dataZone: { input: 2.2, cachedInput: 0.55, output: 8.8 },
      globalBatch: { input: 1, output: 4 },
    },
    note: 'Reasoning tokens are billed as output tokens',
  },
  {
    id: 'o3-mini', name: 'o3-mini (reasoning)', family: 'o-series',
    deployments: {
      global: { input: 1.1, cachedInput: 0.55, output: 4.4 },
      dataZone: { input: 1.21, cachedInput: 0.605, output: 4.84 },
      globalBatch: { input: 0.55, output: 2.2 },
    },
    note: 'Reasoning tokens are billed as output tokens',
  },
  // Partner models sold through Foundry Models (Marketplace-billed; Global
  // Standard only). List prices change often — verify before relying on them.
  {
    id: 'claude-opus-4.6', name: 'Claude Opus 4.6', family: 'Anthropic Claude',
    deployments: { global: { input: 5, cachedInput: 0.5, output: 25 } },
    longContext: { thresholdK: 200, rates: { input: 10, cachedInput: 1, output: 37.5 } },
  },
  {
    id: 'claude-sonnet-4.6', name: 'Claude Sonnet 4.6', family: 'Anthropic Claude',
    deployments: { global: { input: 3, cachedInput: 0.3, output: 15 } },
    longContext: { thresholdK: 200, rates: { input: 6, cachedInput: 0.6, output: 22.5 } },
  },
  {
    id: 'claude-haiku-4.5', name: 'Claude Haiku 4.5', family: 'Anthropic Claude',
    deployments: { global: { input: 1, cachedInput: 0.1, output: 5 } },
  },
  {
    id: 'grok-4', name: 'Grok 4', family: 'xAI Grok',
    deployments: { global: { input: 3, cachedInput: 0.75, output: 15 } },
  },
  {
    id: 'grok-4.1-fast', name: 'Grok 4.1 Fast', family: 'xAI Grok',
    deployments: { global: { input: 0.2, cachedInput: 0.05, output: 0.5 } },
    note: 'High-throughput non-reasoning workloads',
  },
  {
    id: 'llama-3.3-70b', name: 'Llama 3.3 70B Instruct', family: 'Meta Llama',
    deployments: { global: { input: 0.59, output: 0.79 } },
  },
  {
    id: 'mistral-large-2411', name: 'Mistral Large 24.11', family: 'Mistral AI',
    deployments: { global: { input: 2, output: 6 } },
  },
  {
    id: 'mistral-small', name: 'Mistral Small 25.03', family: 'Mistral AI',
    deployments: { global: { input: 0.1, output: 0.3 } },
  },
  {
    id: 'deepseek-r1', name: 'DeepSeek-R1', family: 'DeepSeek',
    deployments: { global: { input: 1.35, output: 5.4 } },
    note: 'Reasoning tokens are billed as output tokens',
  },
  {
    id: 'deepseek-v3', name: 'DeepSeek-V3 (0324)', family: 'DeepSeek',
    deployments: { global: { input: 1.14, output: 4.56 } },
  },
  {
    id: 'phi-4', name: 'Phi-4', family: 'Microsoft Phi',
    deployments: { global: { input: 0.125, output: 0.5 } },
  },
  {
    id: 'phi-4-mini', name: 'Phi-4-mini', family: 'Microsoft Phi',
    deployments: { global: { input: 0.07, output: 0.23 } },
  },
]

export interface EmbeddingModelPricing {
  id: string
  name: string
  /** USD per 1M tokens */
  rate: number
}

export const EMBEDDING_MODELS: EmbeddingModelPricing[] = [
  { id: 'text-embedding-3-small', name: 'text-embedding-3-small', rate: 0.02 },
  { id: 'text-embedding-3-large', name: 'text-embedding-3-large', rate: 0.13 },
  { id: 'text-embedding-ada-002', name: 'text-embedding-ada-002', rate: 0.1 },
]

export interface ToolRates {
  /** USD per Code Interpreter session (sessions last up to 1 hour per thread) */
  codeInterpreterPerSession: number
  /** USD per GB of File Search vector storage per day */
  fileSearchStoragePerGBDay: number
  /** GB of vector storage free per resource */
  fileSearchFreeGB: number
  /** USD per 1,000 File Search tool calls */
  fileSearchPer1KCalls: number
  /** USD per 1,000 Grounding with Bing Search transactions */
  bingGroundingPer1K: number
  /** USD per 1,000 Logic Apps connector actions (Consumption plan) */
  logicAppsPer1KActions: number
  /** USD per vCPU-hour of hosted-agent compute during active sessions */
  hostedVCpuPerHour: number
  /** USD per GiB-hour of hosted-agent memory during active sessions */
  hostedMemGiBPerHour: number
}

export const DEFAULT_TOOL_RATES: ToolRates = {
  codeInterpreterPerSession: 0.03,
  fileSearchStoragePerGBDay: 0.1,
  fileSearchFreeGB: 1,
  fileSearchPer1KCalls: 2.5,
  bingGroundingPer1K: 35,
  // Standard connector actions ($0.000125/action); built-in actions are cheaper
  logicAppsPer1KActions: 0.125,
  // Hosted agents are in preview without a published meter — defaults mirror
  // serverless container compute list prices (active usage). Edit as needed.
  hostedVCpuPerHour: 0.0864,
  hostedMemGiBPerHour: 0.0108,
}

/** Hosted-agent compute tiers (CPU/memory pairs offered by the platform) */
export const HOSTED_TIERS = [
  { vCPU: 0.5, memGiB: 1 },
  { vCPU: 1, memGiB: 2 },
  { vCPU: 2, memGiB: 4 },
]

export interface ServiceCatalogItem {
  id: string
  name: string
  unit: string
  /** USD per unit per month */
  defaultRate: number
  defaultQty: number
  note?: string
}

// Common supporting services for an agent solution. Monthly list prices
// (East US, pay-as-you-go); all editable in the UI.
export const SERVICE_CATALOG: ServiceCatalogItem[] = [
  { id: 'ai-search-basic', name: 'Azure AI Search — Basic', unit: 'unit/month', defaultRate: 73.73, defaultQty: 1, note: 'Knowledge retrieval over your own indexes' },
  { id: 'ai-search-s1', name: 'Azure AI Search — Standard S1', unit: 'unit/month', defaultRate: 245.28, defaultQty: 1 },
  { id: 'cosmos-serverless', name: 'Azure Cosmos DB (serverless)', unit: 'million RUs', defaultRate: 0.25, defaultQty: 10, note: 'Thread / conversation state storage' },
  { id: 'blob-hot', name: 'Blob Storage (hot, LRS)', unit: 'GB/month', defaultRate: 0.018, defaultQty: 100, note: 'Files and artifacts' },
  { id: 'container-apps', name: 'Azure Container Apps', unit: 'vCPU/month', defaultRate: 88, defaultQty: 1, note: 'Hosting your agent app/API (1 vCPU + 2 GiB, always on)' },
  { id: 'log-analytics', name: 'Log Analytics ingestion', unit: 'GB/month', defaultRate: 2.3, defaultQty: 5, note: 'Tracing / observability' },
  { id: 'apim-basic', name: 'API Management — Basic v2', unit: 'unit/month', defaultRate: 147.17, defaultQty: 1, note: 'Optional AI gateway' },
]

/** Sentinel modelId for user-defined models priced via AgentConfig.customRates */
export const CUSTOM_MODEL_ID = 'custom'

export function getModel(id: string): ModelPricing | undefined {
  return MODELS.find(m => m.id === id)
}
