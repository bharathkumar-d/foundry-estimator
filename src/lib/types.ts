import type { DeploymentType, ToolRates, TokenRates } from '../data/pricing'

export interface ToolUsage {
  enabled: boolean
  /** Percent of turns (0–100) that invoke this tool */
  pctOfTurns: number
}

export interface AgentConfig {
  id: string
  name: string
  modelId: string
  deployment: DeploymentType
  /** 'users': traffic = users × sessions; 'runs': headless/workflow traffic = runs/month */
  workloadMode: 'users' | 'runs'
  users: number
  sessionsPerUserPerMonth: number
  /** Sessions per month when workloadMode is 'runs' */
  runsPerMonth: number
  turnsPerSession: number
  /** Avg tokens sent per turn: system prompt + history + user message + knowledge context */
  inputTokensPerTurn: number
  /** Avg tokens generated per turn (incl. reasoning tokens for o-series) */
  outputTokensPerTurn: number
  /** Percent of input tokens served from prompt cache (0–100) */
  cacheHitPct: number
  /** Model invocations per turn — orchestrator + connected agents / workflow steps (≥1) */
  modelCallsPerTurn: number
  /** Bill at the model's long-context premium tier (if the model has one) */
  useLongContext: boolean
  /** Rates used when modelId is CUSTOM_MODEL_ID — for models not in the curated catalog */
  customRates: { name: string; input: number; cachedInput?: number; output: number }
  codeInterpreter: ToolUsage
  fileSearch: ToolUsage & { storageGB: number }
  bingGrounding: ToolUsage
  /** Extra input tokens round-tripped back to the model per tool call (tool results) */
  extraTokensPerToolCall: number
  /** Long-term memory (preview): billed via underlying chat + embedding models */
  memory: {
    enabled: boolean
    /** Memory read/write model tokens per turn (billed ~70% input / 30% output) */
    tokensPerTurn: number
    embeddingTokensPerTurn: number
    /** USD per 1M embedding tokens */
    embeddingRate: number
  }
  /** Logic Apps connector actions invoked by the agent */
  logicApps: { enabled: boolean; actionsPerTurn: number }
  /** Extra model-token cost from evaluations / grader models, as % of model cost */
  evalOverheadPct: number
  /** Hosted agent (bring-your-own-code) compute, billed during active sessions */
  hostedRuntime: {
    enabled: boolean
    vCPU: number
    memGiB: number
    /** Total active session-hours per month across all concurrent sessions */
    sessionHoursPerMonth: number
  }
}

export interface ServiceLine {
  id: string
  name: string
  unit: string
  /** USD per unit per month */
  rate: number
  qty: number
}

/** Per-model rate overrides applied on top of the curated catalog */
export type RateOverrides = Partial<Record<string, Partial<Record<DeploymentType, Partial<TokenRates>>>>>

export interface Scenario {
  agents: AgentConfig[]
  services: ServiceLine[]
  toolRates: ToolRates
  rateOverrides: RateOverrides
  /** Multiplier applied to all USD figures for display (e.g. 0.79 for GBP) */
  currencyRate: number
  currencySymbol: string
}

export type CostCategory = 'model' | 'tool' | 'runtime' | 'service'

export interface CostLine {
  agentId?: string
  agentName?: string
  category: CostCategory
  label: string
  qty: number
  unit: string
  /** USD per unit */
  rate: number
  /** USD per month */
  cost: number
}

export interface AgentBreakdown {
  agentId: string
  agentName: string
  lines: CostLine[]
  monthlyTurns: number
  totalTokensIn: number
  totalTokensOut: number
  total: number
}

export interface ScenarioBreakdown {
  agents: AgentBreakdown[]
  serviceLines: CostLine[]
  servicesTotal: number
  agentsTotal: number
  grandTotal: number
}
