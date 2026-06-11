import { DEFAULT_TOOL_RATES } from '../data/pricing'
import type { AgentConfig, Scenario } from './types'

/** Defaults for fields added after v1 — also used to migrate old share links */
export const AGENT_DEFAULTS: Omit<AgentConfig, 'id' | 'name' | 'modelId' | 'deployment'> = {
  workloadMode: 'users',
  users: 100,
  sessionsPerUserPerMonth: 5,
  runsPerMonth: 1000,
  turnsPerSession: 5,
  inputTokensPerTurn: 1500,
  outputTokensPerTurn: 400,
  cacheHitPct: 30,
  modelCallsPerTurn: 1,
  useLongContext: false,
  customRates: { name: 'Custom model', input: 1, cachedInput: 0.1, output: 4 },
  codeInterpreter: { enabled: false, pctOfTurns: 0 },
  fileSearch: { enabled: false, pctOfTurns: 30, storageGB: 1 },
  bingGrounding: { enabled: false, pctOfTurns: 10 },
  extraTokensPerToolCall: 800,
  memory: { enabled: false, tokensPerTurn: 600, embeddingTokensPerTurn: 600, embeddingRate: 0.02 },
  logicApps: { enabled: false, actionsPerTurn: 2 },
  evalOverheadPct: 0,
  hostedRuntime: { enabled: false, vCPU: 1, memGiB: 2, sessionHoursPerMonth: 100 },
}

export function normalizeAgent(a: Partial<AgentConfig> & Pick<AgentConfig, 'id' | 'name' | 'modelId' | 'deployment'>): AgentConfig {
  return {
    ...AGENT_DEFAULTS,
    ...a,
    customRates: { ...AGENT_DEFAULTS.customRates, ...a.customRates },
    codeInterpreter: { ...AGENT_DEFAULTS.codeInterpreter, ...a.codeInterpreter },
    fileSearch: { ...AGENT_DEFAULTS.fileSearch, ...a.fileSearch },
    bingGrounding: { ...AGENT_DEFAULTS.bingGrounding, ...a.bingGrounding },
    memory: { ...AGENT_DEFAULTS.memory, ...a.memory },
    logicApps: { ...AGENT_DEFAULTS.logicApps, ...a.logicApps },
    hostedRuntime: { ...AGENT_DEFAULTS.hostedRuntime, ...a.hostedRuntime },
  }
}

/** Fill any fields missing from older share links or stale state */
export function normalizeScenario(s: Scenario): Scenario {
  return {
    ...s,
    agents: s.agents.map(normalizeAgent),
    toolRates: { ...DEFAULT_TOOL_RATES, ...s.toolRates },
  }
}
