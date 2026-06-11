import { describe, expect, it } from 'vitest'
import { calculateAgent, calculateScenario, effectiveRates } from './calculator'
import { DEFAULT_TOOL_RATES } from '../data/pricing'
import type { AgentConfig, Scenario } from './types'

const baseAgent: AgentConfig = {
  id: 'a1',
  name: 'Test agent',
  modelId: 'gpt-5.4',
  deployment: 'global',
  users: 100,
  sessionsPerUserPerMonth: 10,
  turnsPerSession: 5,
  inputTokensPerTurn: 1000,
  outputTokensPerTurn: 300,
  cacheHitPct: 0,
  codeInterpreter: { enabled: false, pctOfTurns: 0 },
  fileSearch: { enabled: false, pctOfTurns: 0, storageGB: 0 },
  bingGrounding: { enabled: false, pctOfTurns: 0 },
  extraTokensPerToolCall: 500,
}

describe('calculateAgent — model tokens', () => {
  it('computes plain input/output token cost (GPT-5.4 global: $2.50 in, $15 out)', () => {
    const b = calculateAgent(baseAgent, DEFAULT_TOOL_RATES, {})
    // 100 × 10 × 5 = 5,000 turns; 5M in, 1.5M out
    expect(b.monthlyTurns).toBe(5000)
    expect(b.totalTokensIn).toBe(5_000_000)
    expect(b.totalTokensOut).toBe(1_500_000)
    // 5 × 2.50 + 1.5 × 15 = 12.50 + 22.50 = 35.00
    expect(b.total).toBeCloseTo(35.0, 6)
  })

  it('splits cached input at the cached rate (40% cache hit)', () => {
    const b = calculateAgent({ ...baseAgent, cacheHitPct: 40 }, DEFAULT_TOOL_RATES, {})
    // fresh 3M × 2.50 = 7.50; cached 2M × 0.25 = 0.50; out 1.5M × 15 = 22.50
    expect(b.total).toBeCloseTo(30.5, 6)
    const cached = b.lines.find(l => l.label.includes('cached'))
    expect(cached?.cost).toBeCloseTo(0.5, 6)
  })

  it('ignores cache hit % for models without a cached rate (gpt-5.4-pro)', () => {
    const b = calculateAgent(
      { ...baseAgent, modelId: 'gpt-5.4-pro', cacheHitPct: 50 },
      DEFAULT_TOOL_RATES, {},
    )
    // 5M × 30 + 1.5M × 180 = 150 + 270 = 420
    expect(b.total).toBeCloseTo(420, 6)
    expect(b.lines.find(l => l.label.includes('cached'))).toBeUndefined()
  })

  it('applies rate overrides', () => {
    const rates = effectiveRates('gpt-5.4', 'global', {
      'gpt-5.4': { global: { input: 2 } },
    })
    expect(rates).toEqual({ input: 2, cachedInput: 0.25, output: 15 })
  })
})

describe('calculateAgent — tools', () => {
  it('computes tool costs and feeds tool results back as input tokens', () => {
    const agent: AgentConfig = {
      ...baseAgent,
      codeInterpreter: { enabled: true, pctOfTurns: 30 }, // % of sessions for CI
      fileSearch: { enabled: true, pctOfTurns: 10, storageGB: 3 },
      bingGrounding: { enabled: true, pctOfTurns: 20 },
    }
    const b = calculateAgent(agent, DEFAULT_TOOL_RATES, {})
    // sessions = 1,000 → CI sessions = 300 × $0.03 = $9
    expect(findCost(b, 'Code Interpreter')).toBeCloseTo(9, 6)
    // file search calls = 500 → 0.5K × $2.50 = $1.25
    expect(findCost(b, 'File Search tool calls')).toBeCloseTo(1.25, 6)
    // storage: (3 − 1 free) GB × $0.10/day × 30.4 = $6.08
    expect(findCost(b, 'vector storage')).toBeCloseTo(6.08, 6)
    // bing = 1,000 calls → 1K × $35 = $35
    expect(findCost(b, 'Bing')).toBeCloseTo(35, 6)
    // extra input tokens: (300 + 500 + 1000) × 500 = 900K
    expect(b.totalTokensIn).toBe(5_900_000)
    // model: 5.9 × 2.50 + 1.5 × 15 = 14.75 + 22.50 = 37.25; tools = 51.33
    expect(b.total).toBeCloseTo(37.25 + 51.33, 6)
  })

  it('charges no storage under the free GB allowance', () => {
    const agent: AgentConfig = {
      ...baseAgent,
      fileSearch: { enabled: true, pctOfTurns: 0, storageGB: 0.5 },
    }
    const b = calculateAgent(agent, DEFAULT_TOOL_RATES, {})
    expect(b.lines.find(l => l.label.includes('vector storage'))).toBeUndefined()
  })
})

describe('calculateScenario', () => {
  it('sums agents and services into a grand total', () => {
    const scenario: Scenario = {
      agents: [baseAgent, { ...baseAgent, id: 'a2', name: 'Second' }],
      services: [
        { id: 's1', name: 'AI Search', unit: 'unit/month', rate: 73.73, qty: 1 },
        { id: 's2', name: 'Blob', unit: 'GB/month', rate: 0.018, qty: 100 },
      ],
      toolRates: DEFAULT_TOOL_RATES,
      rateOverrides: {},
      currencyRate: 1,
      currencySymbol: '$',
    }
    const b = calculateScenario(scenario)
    expect(b.agentsTotal).toBeCloseTo(70, 6)
    expect(b.servicesTotal).toBeCloseTo(73.73 + 1.8, 6)
    expect(b.grandTotal).toBeCloseTo(70 + 75.53, 6)
  })
})

describe('share encoding', () => {
  it('roundtrips a scenario through the URL encoding', async () => {
    const { encodeScenario, decodeScenario } = await import('./share')
    const scenario: Scenario = {
      agents: [{ ...baseAgent, name: 'Round & trip / agent' }],
      services: [{ id: 's1', name: 'AI Search', unit: 'unit/month', rate: 73.73, qty: 1 }],
      toolRates: DEFAULT_TOOL_RATES,
      rateOverrides: { 'gpt-5.4': { global: { input: 2 } } },
      currencyRate: 0.79,
      currencySymbol: '£',
    }
    expect(decodeScenario(encodeScenario(scenario))).toEqual(scenario)
    expect(decodeScenario('not-a-valid-blob')).toBeNull()
  })
})

function findCost(b: ReturnType<typeof calculateAgent>, needle: string): number {
  const l = b.lines.find(l => l.label.includes(needle))
  if (!l) throw new Error(`no line matching ${needle}`)
  return l.cost
}
