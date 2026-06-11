import { useState } from 'react'
import {
  DEFAULT_TOOL_RATES,
  DEPLOYMENT_LABELS,
  getModel,
  type DeploymentType,
  type ToolRates,
} from '../data/pricing'
import { effectiveRates } from '../lib/calculator'
import type { AgentConfig, RateOverrides } from '../lib/types'

const TOOL_RATE_LABELS: Record<keyof ToolRates, string> = {
  codeInterpreterPerSession: 'Code Interpreter ($/session)',
  fileSearchStoragePerGBDay: 'File Search storage ($/GB/day)',
  fileSearchFreeGB: 'File Search free allowance (GB)',
  fileSearchPer1KCalls: 'File Search calls ($/1K)',
  bingGroundingPer1K: 'Bing grounding ($/1K transactions)',
  logicAppsPer1KActions: 'Logic Apps actions ($/1K)',
  hostedVCpuPerHour: 'Hosted runtime ($/vCPU-hour)',
  hostedMemGiBPerHour: 'Hosted runtime ($/GiB-hour)',
}

export function RateEditor(props: {
  agents: AgentConfig[]
  toolRates: ToolRates
  overrides: RateOverrides
  onToolRates: (t: ToolRates) => void
  onOverrides: (o: RateOverrides) => void
}) {
  const [open, setOpen] = useState(false)

  // Distinct model+deployment combos in use across agents
  const combos = [...new Map(
    props.agents.map(a => [`${a.modelId}|${a.deployment}`, a] as const),
  ).values()]

  const setOverride = (modelId: string, dep: DeploymentType, field: 'input' | 'cachedInput' | 'output', v: number) => {
    props.onOverrides({
      ...props.overrides,
      [modelId]: {
        ...props.overrides[modelId],
        [dep]: { ...props.overrides[modelId]?.[dep], [field]: v },
      },
    })
  }

  const hasOverrides = Object.keys(props.overrides).length > 0 ||
    JSON.stringify(props.toolRates) !== JSON.stringify(DEFAULT_TOOL_RATES)

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <header className="flex items-center justify-between px-4 py-3">
        <button type="button" onClick={() => setOpen(!open)} className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <svg width="16" height="16" viewBox="0 0 16 16" className={`text-slate-400 transition-transform ${open ? 'rotate-90' : ''}`}>
            <path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          Rates {hasOverrides && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">edited</span>}
        </button>
        {hasOverrides && (
          <button
            type="button"
            onClick={() => { props.onOverrides({}); props.onToolRates({ ...DEFAULT_TOOL_RATES }) }}
            className="text-xs font-medium text-azure-600 hover:underline"
          >
            Reset to defaults
          </button>
        )}
      </header>
      {open && (
        <div className="flex flex-col gap-4 border-t border-slate-100 p-4">
          <p className="text-xs text-slate-400">
            All rates are USD list prices and fully editable — adjust them to match your agreement or newer published pricing.
          </p>
          {combos.map(a => {
            const rates = effectiveRates(a.modelId, a.deployment, props.overrides)
            const model = getModel(a.modelId)
            if (!rates || !model) return null
            return (
              <div key={`${a.modelId}|${a.deployment}`}>
                <h4 className="mb-1 text-xs font-semibold text-slate-600">
                  {model.name} · {DEPLOYMENT_LABELS[a.deployment]} <span className="font-normal text-slate-400">($ per 1M tokens)</span>
                </h4>
                <div className="grid grid-cols-3 gap-2">
                  <RateInput label="Input" value={rates.input} onChange={v => setOverride(a.modelId, a.deployment, 'input', v)} />
                  {rates.cachedInput !== undefined && (
                    <RateInput label="Cached input" value={rates.cachedInput} onChange={v => setOverride(a.modelId, a.deployment, 'cachedInput', v)} />
                  )}
                  <RateInput label="Output" value={rates.output} onChange={v => setOverride(a.modelId, a.deployment, 'output', v)} />
                </div>
              </div>
            )
          })}
          <div>
            <h4 className="mb-1 text-xs font-semibold text-slate-600">Tool rates</h4>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(TOOL_RATE_LABELS) as (keyof ToolRates)[]).map(k => (
                <RateInput
                  key={k}
                  label={TOOL_RATE_LABELS[k]}
                  value={props.toolRates[k]}
                  onChange={v => props.onToolRates({ ...props.toolRates, [k]: v })}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

function RateInput(props: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="flex flex-col gap-0.5 text-xs text-slate-500">
      <span>{props.label}</span>
      <input
        type="number"
        className="rounded-md border border-slate-200 px-2 py-1 text-sm tabular-nums focus:border-azure-500 focus:outline-none"
        value={props.value}
        min={0}
        step={0.001}
        onChange={e => props.onChange(Number(e.target.value))}
      />
    </label>
  )
}
