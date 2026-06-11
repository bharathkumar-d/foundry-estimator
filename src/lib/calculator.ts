import { getModel, type TokenRates, type ToolRates } from '../data/pricing'
import type {
  AgentConfig,
  AgentBreakdown,
  CostLine,
  RateOverrides,
  Scenario,
  ScenarioBreakdown,
  ServiceLine,
} from './types'

const DAYS_PER_MONTH = 30.4

export function effectiveRates(
  modelId: string,
  deployment: AgentConfig['deployment'],
  overrides: RateOverrides,
): TokenRates | undefined {
  const base = getModel(modelId)?.deployments[deployment]
  if (!base) return undefined
  const o = overrides[modelId]?.[deployment]
  return { ...base, ...o }
}

export function calculateAgent(
  agent: AgentConfig,
  toolRates: ToolRates,
  overrides: RateOverrides,
): AgentBreakdown {
  const lines: CostLine[] = []
  const monthlySessions = agent.users * agent.sessionsPerUserPerMonth
  const monthlyTurns = monthlySessions * agent.turnsPerSession

  const toolCalls = (u: { enabled: boolean; pctOfTurns: number }) =>
    u.enabled ? monthlyTurns * (u.pctOfTurns / 100) : 0

  const ciCalls = agent.codeInterpreter.enabled
    ? monthlySessions * (agent.codeInterpreter.pctOfTurns / 100)
    : 0
  const fsCalls = toolCalls(agent.fileSearch)
  const bingCalls = toolCalls(agent.bingGrounding)

  // Tool results are fed back to the model as additional input tokens
  const extraInputTokens = (fsCalls + bingCalls + ciCalls) * agent.extraTokensPerToolCall

  const tokensIn = monthlyTurns * agent.inputTokensPerTurn + extraInputTokens
  const tokensOut = monthlyTurns * agent.outputTokensPerTurn

  const rates = effectiveRates(agent.modelId, agent.deployment, overrides)
  const modelName = getModel(agent.modelId)?.name ?? agent.modelId

  if (rates) {
    const cachedRate = rates.cachedInput
    const cachedShare = cachedRate !== undefined ? agent.cacheHitPct / 100 : 0
    const cachedTokens = tokensIn * cachedShare
    const freshTokens = tokensIn - cachedTokens

    lines.push(line(agent, 'model', `${modelName} — input tokens`, freshTokens / 1e6, '1M tokens', rates.input))
    if (cachedTokens > 0 && cachedRate !== undefined) {
      lines.push(line(agent, 'model', `${modelName} — cached input tokens`, cachedTokens / 1e6, '1M tokens', cachedRate))
    }
    lines.push(line(agent, 'model', `${modelName} — output tokens`, tokensOut / 1e6, '1M tokens', rates.output))
  }

  if (ciCalls > 0) {
    lines.push(line(agent, 'tool', 'Code Interpreter sessions', ciCalls, 'session', toolRates.codeInterpreterPerSession))
  }
  if (agent.fileSearch.enabled) {
    if (fsCalls > 0) {
      lines.push(line(agent, 'tool', 'File Search tool calls', fsCalls / 1000, '1K calls', toolRates.fileSearchPer1KCalls))
    }
    const billableGB = Math.max(0, agent.fileSearch.storageGB - toolRates.fileSearchFreeGB)
    if (billableGB > 0) {
      lines.push(line(agent, 'tool', 'File Search vector storage', billableGB, 'GB/month', toolRates.fileSearchStoragePerGBDay * DAYS_PER_MONTH))
    }
  }
  if (bingCalls > 0) {
    lines.push(line(agent, 'tool', 'Grounding with Bing Search', bingCalls / 1000, '1K transactions', toolRates.bingGroundingPer1K))
  }

  return {
    agentId: agent.id,
    agentName: agent.name,
    lines,
    monthlyTurns,
    totalTokensIn: tokensIn,
    totalTokensOut: tokensOut,
    total: sum(lines),
  }
}

function line(
  agent: AgentConfig,
  category: CostLine['category'],
  label: string,
  qty: number,
  unit: string,
  rate: number,
): CostLine {
  return {
    agentId: agent.id,
    agentName: agent.name,
    category,
    label,
    qty,
    unit,
    rate,
    cost: qty * rate,
  }
}

export function calculateServices(services: ServiceLine[]): CostLine[] {
  return services.map(s => ({
    category: 'service' as const,
    label: s.name,
    qty: s.qty,
    unit: s.unit,
    rate: s.rate,
    cost: s.qty * s.rate,
  }))
}

export function calculateScenario(scenario: Scenario): ScenarioBreakdown {
  const agents = scenario.agents.map(a =>
    calculateAgent(a, scenario.toolRates, scenario.rateOverrides),
  )
  const serviceLines = calculateServices(scenario.services)
  const agentsTotal = agents.reduce((acc, a) => acc + a.total, 0)
  const servicesTotal = sum(serviceLines)
  return {
    agents,
    serviceLines,
    servicesTotal,
    agentsTotal,
    grandTotal: agentsTotal + servicesTotal,
  }
}

function sum(lines: CostLine[]): number {
  return lines.reduce((acc, l) => acc + l.cost, 0)
}

export function formatMoney(usd: number, symbol = '$', rate = 1): string {
  const v = usd * rate
  const decimals = v !== 0 && Math.abs(v) < 0.01 ? 4 : 2
  return symbol + v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
}

export function formatQty(qty: number): string {
  if (qty === 0) return '0'
  if (Math.abs(qty) < 0.01) return qty.toPrecision(2)
  return qty.toLocaleString('en-US', { maximumFractionDigits: 2 })
}
