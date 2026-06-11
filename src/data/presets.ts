import type { AgentConfig } from '../lib/types'

export interface Preset {
  id: string
  name: string
  description: string
  config: Omit<AgentConfig, 'id'>
}

export const PRESETS: Preset[] = [
  {
    id: 'support',
    name: 'Customer support agent',
    description: 'External-facing Q&A over product docs with web grounding for fresh info',
    config: {
      name: 'Customer support agent',
      modelId: 'gpt-5.4-mini',
      deployment: 'global',
      users: 2000,
      sessionsPerUserPerMonth: 2,
      turnsPerSession: 6,
      inputTokensPerTurn: 1800,
      outputTokensPerTurn: 350,
      cacheHitPct: 50,
      codeInterpreter: { enabled: false, pctOfTurns: 0 },
      fileSearch: { enabled: true, pctOfTurns: 60, storageGB: 2 },
      bingGrounding: { enabled: true, pctOfTurns: 10 },
      extraTokensPerToolCall: 800,
    },
  },
  {
    id: 'knowledge',
    name: 'Internal knowledge assistant',
    description: 'Employee assistant grounded in company documents via File Search',
    config: {
      name: 'Internal knowledge assistant',
      modelId: 'gpt-5.4',
      deployment: 'dataZone',
      users: 500,
      sessionsPerUserPerMonth: 8,
      turnsPerSession: 4,
      inputTokensPerTurn: 2500,
      outputTokensPerTurn: 500,
      cacheHitPct: 40,
      codeInterpreter: { enabled: false, pctOfTurns: 0 },
      fileSearch: { enabled: true, pctOfTurns: 80, storageGB: 10 },
      bingGrounding: { enabled: false, pctOfTurns: 0 },
      extraTokensPerToolCall: 1200,
    },
  },
  {
    id: 'analyst',
    name: 'Data analyst agent',
    description: 'Analyzes uploaded data with Code Interpreter, moderate reasoning',
    config: {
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
    },
  },
  {
    id: 'automation',
    name: 'Background automation agent',
    description: 'Headless agent processing items in batch — no human users',
    config: {
      name: 'Background automation agent',
      modelId: 'gpt-5.4-nano',
      deployment: 'globalBatch',
      users: 1,
      sessionsPerUserPerMonth: 10000,
      turnsPerSession: 3,
      inputTokensPerTurn: 2000,
      outputTokensPerTurn: 400,
      cacheHitPct: 60,
      codeInterpreter: { enabled: false, pctOfTurns: 0 },
      fileSearch: { enabled: false, pctOfTurns: 0, storageGB: 0 },
      bingGrounding: { enabled: false, pctOfTurns: 0 },
      extraTokensPerToolCall: 0,
    },
  },
]

export function blankAgent(): Omit<AgentConfig, 'id'> {
  return {
    name: 'New agent',
    modelId: 'gpt-5.4-mini',
    deployment: 'global',
    users: 100,
    sessionsPerUserPerMonth: 5,
    turnsPerSession: 5,
    inputTokensPerTurn: 1500,
    outputTokensPerTurn: 400,
    cacheHitPct: 30,
    codeInterpreter: { enabled: false, pctOfTurns: 0 },
    fileSearch: { enabled: false, pctOfTurns: 30, storageGB: 1 },
    bingGrounding: { enabled: false, pctOfTurns: 10 },
    extraTokensPerToolCall: 800,
  }
}
