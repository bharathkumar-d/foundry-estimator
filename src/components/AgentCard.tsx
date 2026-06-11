import { useState } from 'react'
import { DEPLOYMENT_LABELS, MODELS, getModel, type DeploymentType } from '../data/pricing'
import { formatMoney } from '../lib/calculator'
import type { AgentBreakdown, AgentConfig } from '../lib/types'
import { NumberField, SelectField, SliderField, Toggle } from './fields'

export function AgentCard(props: {
  agent: AgentConfig
  breakdown: AgentBreakdown
  currencySymbol: string
  currencyRate: number
  onChange: (a: AgentConfig) => void
  onDuplicate: () => void
  onRemove: () => void
  canRemove: boolean
}) {
  const { agent, breakdown } = props
  const [open, setOpen] = useState(true)
  const model = getModel(agent.modelId)
  const deployments = model ? (Object.keys(model.deployments) as DeploymentType[]) : []

  const set = (patch: Partial<AgentConfig>) => props.onChange({ ...agent, ...patch })

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <header className="flex items-center gap-2 border-b border-slate-100 px-4 py-3">
        <button
          type="button"
          aria-label={open ? 'Collapse agent' : 'Expand agent'}
          onClick={() => setOpen(!open)}
          className="text-slate-400 hover:text-slate-600"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" className={`transition-transform ${open ? 'rotate-90' : ''}`}>
            <path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
        <input
          className="min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-1 py-0.5 text-sm font-semibold text-slate-900 hover:border-slate-200 focus:border-azure-500 focus:outline-none"
          value={agent.name}
          onChange={e => set({ name: e.target.value })}
          aria-label="Agent name"
        />
        <span className="text-sm font-semibold tabular-nums text-azure-700">
          {formatMoney(breakdown.total, props.currencySymbol, props.currencyRate)}/mo
        </span>
        <button
          type="button"
          onClick={props.onDuplicate}
          title="Duplicate agent"
          className="rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100"
        >
          Duplicate
        </button>
        {props.canRemove && (
          <button
            type="button"
            onClick={props.onRemove}
            title="Remove agent"
            className="rounded-md px-2 py-1 text-xs font-medium text-red-500 hover:bg-red-50"
          >
            Remove
          </button>
        )}
      </header>

      {open && (
        <div className="flex flex-col gap-5 p-4">
          <div className="grid grid-cols-2 gap-3">
            <SelectField
              label="Model"
              value={agent.modelId}
              onChange={modelId => {
                const m = getModel(modelId)
                const dep = m && !m.deployments[agent.deployment]
                  ? (Object.keys(m.deployments)[0] as DeploymentType)
                  : agent.deployment
                set({ modelId, deployment: dep })
              }}
            >
              {[...new Set(MODELS.map(m => m.family))].map(family => (
                <optgroup key={family} label={family}>
                  {MODELS.filter(m => m.family === family).map(m => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </optgroup>
              ))}
            </SelectField>
            <SelectField
              label="Deployment type"
              value={agent.deployment}
              onChange={v => set({ deployment: v as DeploymentType })}
            >
              {deployments.map(d => (
                <option key={d} value={d}>{DEPLOYMENT_LABELS[d]}</option>
              ))}
            </SelectField>
          </div>
          {model?.note && <p className="-mt-3 text-xs text-slate-400">{model.note}</p>}

          <div>
            <h4 className="mb-2 text-xs font-semibold tracking-wide text-slate-400 uppercase">Workload</h4>
            <div className="grid grid-cols-3 gap-3">
              <NumberField label="Users" value={agent.users} onChange={v => set({ users: v })} />
              <NumberField label="Sessions / user / mo" value={agent.sessionsPerUserPerMonth} onChange={v => set({ sessionsPerUserPerMonth: v })} />
              <NumberField label="Turns / session" value={agent.turnsPerSession} onChange={v => set({ turnsPerSession: v })} title="One turn = one user message + one agent response" />
              <NumberField label="Input tokens / turn" value={agent.inputTokensPerTurn} onChange={v => set({ inputTokensPerTurn: v })} step={100} title="System prompt + conversation history + user message + retrieved context" />
              <NumberField label="Output tokens / turn" value={agent.outputTokensPerTurn} onChange={v => set({ outputTokensPerTurn: v })} step={50} title="Response tokens; for reasoning models include reasoning tokens" />
              <div className="col-span-1">
                <SliderField label="Prompt cache hit" value={agent.cacheHitPct} onChange={v => set({ cacheHitPct: v })} />
              </div>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              ≈ {breakdown.monthlyTurns.toLocaleString()} turns/mo · {(breakdown.totalTokensIn / 1e6).toFixed(1)}M tokens in · {(breakdown.totalTokensOut / 1e6).toFixed(1)}M out
            </p>
          </div>

          <div>
            <h4 className="mb-2 text-xs font-semibold tracking-wide text-slate-400 uppercase">Tools</h4>
            <div className="flex flex-col gap-3">
              <div className="rounded-lg border border-slate-100 bg-slate-50/60 p-3">
                <Toggle
                  label="File Search (vector store)"
                  checked={agent.fileSearch.enabled}
                  onChange={enabled => set({ fileSearch: { ...agent.fileSearch, enabled } })}
                />
                {agent.fileSearch.enabled && (
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <SliderField
                      label="Turns using file search"
                      value={agent.fileSearch.pctOfTurns}
                      onChange={pctOfTurns => set({ fileSearch: { ...agent.fileSearch, pctOfTurns } })}
                    />
                    <NumberField
                      label="Vector storage"
                      value={agent.fileSearch.storageGB}
                      onChange={storageGB => set({ fileSearch: { ...agent.fileSearch, storageGB } })}
                      step={0.5}
                      suffix="GB"
                      title="First 1 GB is free"
                    />
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-slate-100 bg-slate-50/60 p-3">
                <Toggle
                  label="Grounding with Bing Search"
                  checked={agent.bingGrounding.enabled}
                  onChange={enabled => set({ bingGrounding: { ...agent.bingGrounding, enabled } })}
                />
                {agent.bingGrounding.enabled && (
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <SliderField
                      label="Turns using web grounding"
                      value={agent.bingGrounding.pctOfTurns}
                      onChange={pctOfTurns => set({ bingGrounding: { ...agent.bingGrounding, pctOfTurns } })}
                    />
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-slate-100 bg-slate-50/60 p-3">
                <Toggle
                  label="Code Interpreter"
                  checked={agent.codeInterpreter.enabled}
                  onChange={enabled => set({ codeInterpreter: { ...agent.codeInterpreter, enabled } })}
                  hint="Billed per session; a session covers up to 1 hour of use in a thread"
                />
                {agent.codeInterpreter.enabled && (
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <SliderField
                      label="Sessions using code interpreter"
                      value={agent.codeInterpreter.pctOfTurns}
                      onChange={pctOfTurns => set({ codeInterpreter: { ...agent.codeInterpreter, pctOfTurns } })}
                    />
                  </div>
                )}
              </div>

              {(agent.fileSearch.enabled || agent.bingGrounding.enabled || agent.codeInterpreter.enabled) && (
                <div className="grid grid-cols-2 gap-3">
                  <NumberField
                    label="Extra input tokens / tool call"
                    value={agent.extraTokensPerToolCall}
                    onChange={v => set({ extraTokensPerToolCall: v })}
                    step={100}
                    title="Tool results are sent back to the model and billed as input tokens"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
