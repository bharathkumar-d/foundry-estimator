import { AGENT_DEFAULTS } from '../lib/normalize'
import type { AgentConfig } from '../lib/types'

export interface Preset {
  id: string
  name: string
  description: string
  config: Omit<AgentConfig, 'id'>
}

type PresetPartial = Partial<Omit<AgentConfig, 'id'>> & Pick<AgentConfig, 'name' | 'modelId' | 'deployment'>

const make = (p: PresetPartial): Omit<AgentConfig, 'id'> => ({
  ...AGENT_DEFAULTS,
  ...p,
  customRates: { ...AGENT_DEFAULTS.customRates, ...p.customRates },
  codeInterpreter: { ...AGENT_DEFAULTS.codeInterpreter, ...p.codeInterpreter },
  fileSearch: { ...AGENT_DEFAULTS.fileSearch, ...p.fileSearch },
  bingGrounding: { ...AGENT_DEFAULTS.bingGrounding, ...p.bingGrounding },
  memory: { ...AGENT_DEFAULTS.memory, ...p.memory },
  logicApps: { ...AGENT_DEFAULTS.logicApps, ...p.logicApps },
  hostedRuntime: { ...AGENT_DEFAULTS.hostedRuntime, ...p.hostedRuntime },
})

export const PRESETS: Preset[] = [
  {
    id: 'support',
    name: 'Customer support agent',
    description: 'External-facing Q&A over product docs with web grounding for fresh info',
    config: make({
      name: 'Customer support agent',
      modelId: 'gpt-5.4-mini',
      deployment: 'global',
      users: 2000,
      sessionsPerUserPerMonth: 2,
      turnsPerSession: 6,
      inputTokensPerTurn: 1800,
      outputTokensPerTurn: 350,
      cacheHitPct: 50,
      fileSearch: { enabled: true, pctOfTurns: 60, storageGB: 2 },
      bingGrounding: { enabled: true, pctOfTurns: 10 },
    }),
  },
  {
    id: 'knowledge',
    name: 'Internal knowledge assistant',
    description: 'Employee assistant grounded in company documents, with long-term memory',
    config: make({
      name: 'Internal knowledge assistant',
      modelId: 'gpt-5.4',
      deployment: 'dataZone',
      users: 500,
      sessionsPerUserPerMonth: 8,
      turnsPerSession: 4,
      inputTokensPerTurn: 2500,
      outputTokensPerTurn: 500,
      cacheHitPct: 40,
      fileSearch: { enabled: true, pctOfTurns: 80, storageGB: 10 },
      extraTokensPerToolCall: 1200,
      memory: { enabled: true, tokensPerTurn: 600, embeddingTokensPerTurn: 600, embeddingRate: 0.02 },
    }),
  },
  {
    id: 'analyst',
    name: 'Data analyst agent',
    description: 'Analyzes uploaded data with Code Interpreter, moderate reasoning',
    config: make({
      name: 'Data analyst agent',
      modelId: 'gpt-5.4',
      deployment: 'global',
      users: 50,
      sessionsPerUserPerMonth: 12,
      turnsPerSession: 10,
      inputTokensPerTurn: 3000,
      outputTokensPerTurn: 900,
      cacheHitPct: 30,
      codeInterpreter: { enabled: true, pctOfTurns: 80 },
      fileSearch: { enabled: false, pctOfTurns: 0, storageGB: 0 },
      bingGrounding: { enabled: false, pctOfTurns: 0 },
      extraTokensPerToolCall: 1500,
    }),
  },
  {
    id: 'workflow',
    name: 'Multi-agent workflow',
    description: 'Orchestrator + connected agents processing requests, with Logic Apps actions',
    config: make({
      name: 'Multi-agent workflow',
      modelId: 'gpt-5.4',
      deployment: 'global',
      workloadMode: 'runs',
      runsPerMonth: 5000,
      turnsPerSession: 4,
      inputTokensPerTurn: 2000,
      outputTokensPerTurn: 500,
      cacheHitPct: 40,
      modelCallsPerTurn: 3,
      logicApps: { enabled: true, actionsPerTurn: 4 },
      evalOverheadPct: 5,
    }),
  },
  {
    id: 'automation',
    name: 'Background automation agent',
    description: 'Headless batch agent processing items — no human users',
    config: make({
      name: 'Background automation agent',
      modelId: 'gpt-5.4-nano',
      deployment: 'globalBatch',
      workloadMode: 'runs',
      runsPerMonth: 10000,
      turnsPerSession: 3,
      inputTokensPerTurn: 2000,
      outputTokensPerTurn: 400,
      cacheHitPct: 60,
      fileSearch: { enabled: false, pctOfTurns: 0, storageGB: 0 },
      bingGrounding: { enabled: false, pctOfTurns: 0 },
      extraTokensPerToolCall: 0,
    }),
  },
  {
    id: 'hosted',
    name: 'Hosted code agent',
    description: 'Bring-your-own-code agent (LangGraph / Agent Framework) on managed compute',
    config: make({
      name: 'Hosted code agent',
      modelId: 'claude-sonnet-4.6',
      deployment: 'global',
      workloadMode: 'runs',
      runsPerMonth: 2000,
      turnsPerSession: 6,
      inputTokensPerTurn: 2500,
      outputTokensPerTurn: 600,
      cacheHitPct: 40,
      hostedRuntime: { enabled: true, vCPU: 1, memGiB: 2, sessionHoursPerMonth: 300 },
    }),
  },
]

export function blankAgent(): Omit<AgentConfig, 'id'> {
  return make({ name: 'New agent', modelId: 'gpt-5.4-mini', deployment: 'global' })
}
