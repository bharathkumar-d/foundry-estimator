import { useMemo, useState } from 'react'
import { CUSTOM_MODEL_ID, DEPLOYMENT_LABELS, HOSTED_TIERS, MODELS, getModel, type DeploymentType } from '../data/pricing'
import { effectiveRates, formatMoney, monthlySessions } from '../lib/calculator'
import type { AgentBreakdown, AgentConfig } from '../lib/types'
import { ModelCombobox } from './ModelCombobox'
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
  const [advanced, setAdvanced] = useState(
    agent.memory.enabled || agent.logicApps.enabled || agent.hostedRuntime.enabled || agent.evalOverheadPct > 0,
  )
  const [showCompare, setShowCompare] = useState(false)
  const isCustom = agent.modelId === CUSTOM_MODEL_ID
  const model = getModel(agent.modelId)
  const deployments = model ? (Object.keys(model.deployments) as DeploymentType[]) : []
  const runsMode = agent.workloadMode === 'runs'

  const set = (patch: Partial<AgentConfig>) => props.onChange({ ...agent, ...patch })

  const fmt = (v: number) => formatMoney(v, props.currencySymbol, props.currencyRate)

  const sessions = monthlySessions(agent)
  const costPerSession = sessions > 0 ? breakdown.total / sessions : 0

  const currentModelCost = breakdown.lines
    .filter(l => l.category === 'model')
    .reduce((acc, l) => acc + l.cost, 0)

  const modelComparisons = useMemo(() => {
    const monthlyTurns = sessions * agent.turnsPerSession
    const mult = Math.max(1, agent.modelCallsPerTurn)
    const tokensIn = monthlyTurns * agent.inputTokensPerTurn * mult
    const tokensOut = monthlyTurns * agent.outputTokensPerTurn * mult

    return MODELS.map(m => {
      const dep: DeploymentType = m.deployments[agent.deployment]
        ? agent.deployment
        : (Object.keys(m.deployments)[0] as DeploymentType)
      const rates = effectiveRates(m.id, dep, {})
      if (!rates) return null
      const cachedShare = rates.cachedInput !== undefined ? agent.cacheHitPct / 100 : 0
      const modelCost =
        (tokensIn * (1 - cachedShare) * rates.input +
          tokensIn * cachedShare * (rates.cachedInput ?? rates.input) +
          tokensOut * rates.output) / 1e6
      const estimatedTotal = breakdown.total - currentModelCost + modelCost
      return { model: m, modelCost, estimatedTotal, dep }
    })
      .filter(Boolean)
      .sort((a, b) => a!.estimatedTotal - b!.estimatedTotal) as {
        model: (typeof MODELS)[number]
        modelCost: number
        estimatedTotal: number
        dep: DeploymentType
      }[]
  }, [agent, sessions, breakdown.total, currentModelCost])

  const batchSavings = useMemo(() => {
    if (agent.deployment === 'globalBatch' || !model?.deployments.globalBatch) return null
    const batchRates = model.deployments.globalBatch
    const monthlyTurns = sessions * agent.turnsPerSession
    const mult = Math.max(1, agent.modelCallsPerTurn)
    const tokensIn = monthlyTurns * agent.inputTokensPerTurn * mult
    const tokensOut = monthlyTurns * agent.outputTokensPerTurn * mult
    const cachedShare = batchRates.cachedInput !== undefined ? agent.cacheHitPct / 100 : 0
    const batchModelCost =
      (tokensIn * (1 - cachedShare) * batchRates.input +
        tokensIn * cachedShare * (batchRates.cachedInput ?? batchRates.input) +
        tokensOut * batchRates.output) / 1e6
    const saving = currentModelCost - batchModelCost
    const pct = currentModelCost > 0 ? (saving / currentModelCost) * 100 : 0
    if (pct < 5) return null
    return { saving, pct }
  }, [agent, model, sessions, currentModelCost])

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
          {fmt(breakdown.total)}/mo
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
            <ModelCombobox
              label="Model"
              value={agent.modelId}
              customName={agent.customRates.name}
              onChange={modelId => {
                const m = getModel(modelId)
                const dep = m && !m.deployments[agent.deployment]
                  ? (Object.keys(m.deployments)[0] as DeploymentType)
                  : agent.deployment
                set({ modelId, deployment: dep, useLongContext: false })
              }}
            />
            {!isCustom && (
              <SelectField
                label="Deployment type"
                value={agent.deployment}
                onChange={v => set({ deployment: v as DeploymentType })}
              >
                {deployments.map(d => (
                  <option key={d} value={d}>{DEPLOYMENT_LABELS[d]}</option>
                ))}
              </SelectField>
            )}
          </div>
          {isCustom && (
            <div className="-mt-2 rounded-lg border border-slate-100 bg-slate-50/60 p-3">
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
                  <span>Model name</span>
                  <input
                    className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 focus:border-azure-500 focus:outline-none"
                    value={agent.customRates.name}
                    onChange={e => set({ customRates: { ...agent.customRates, name: e.target.value } })}
                    placeholder="e.g. Cohere Command A"
                  />
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <NumberField
                    label="Input"
                    value={agent.customRates.input}
                    onChange={input => set({ customRates: { ...agent.customRates, input } })}
                    step={0.05}
                    suffix="$/1M"
                  />
                  <NumberField
                    label="Cached in"
                    value={agent.customRates.cachedInput ?? 0}
                    onChange={cachedInput => set({ customRates: { ...agent.customRates, cachedInput } })}
                    step={0.01}
                    suffix="$/1M"
                  />
                  <NumberField
                    label="Output"
                    value={agent.customRates.output}
                    onChange={output => set({ customRates: { ...agent.customRates, output } })}
                    step={0.05}
                    suffix="$/1M"
                  />
                </div>
              </div>
              <p className="mt-2 text-xs text-slate-400">USD per 1M tokens — copy from the model's Azure Marketplace or provider pricing page.</p>
            </div>
          )}
          {model?.note && <p className="-mt-3 text-xs text-slate-400">{model.note}</p>}
          {model?.longContext && (
            <div className="-mt-2">
              <Toggle
                label={`Long-context tier (> ${model.longContext.thresholdK}K input tokens)`}
                checked={agent.useLongContext}
                onChange={useLongContext => set({ useLongContext })}
                hint="Bills all tokens at the premium long-context rates"
              />
            </div>
          )}

          {batchSavings && (
            <div className="-mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
              Global Batch deployment would save ~{fmt(batchSavings.saving)}/mo ({batchSavings.pct.toFixed(0)}% of model cost) for non-latency-sensitive workloads.
            </div>
          )}

          <div>
            <div className="mb-2 flex items-center justify-between">
              <h4 className="text-xs font-semibold tracking-wide text-slate-400 uppercase">Workload</h4>
              <div className="flex rounded-md border border-slate-200 p-0.5 text-xs" role="group" aria-label="Workload mode">
                <button
                  type="button"
                  onClick={() => set({ workloadMode: 'users' })}
                  className={`rounded px-2 py-0.5 font-medium ${!runsMode ? 'bg-azure-600 text-white' : 'text-slate-500 hover:bg-slate-100'}`}
                >
                  User-driven
                </button>
                <button
                  type="button"
                  onClick={() => set({ workloadMode: 'runs' })}
                  title="Headless / workflow traffic measured in runs instead of users"
                  className={`rounded px-2 py-0.5 font-medium ${runsMode ? 'bg-azure-600 text-white' : 'text-slate-500 hover:bg-slate-100'}`}
                >
                  Run-driven
                </button>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {runsMode ? (
                <NumberField label="Runs / month" value={agent.runsPerMonth} onChange={v => set({ runsPerMonth: v })} step={100} title="One run = one workflow execution or processed item" />
              ) : (
                <>
                  <NumberField label="Users" value={agent.users} onChange={v => set({ users: v })} />
                  <NumberField label="Sessions / user / mo" value={agent.sessionsPerUserPerMonth} onChange={v => set({ sessionsPerUserPerMonth: v })} />
                </>
              )}
              <NumberField label={runsMode ? 'Turns / run' : 'Turns / session'} value={agent.turnsPerSession} onChange={v => set({ turnsPerSession: v })} title="One turn = one request + one agent response" />
              <NumberField label="Input tokens / turn" value={agent.inputTokensPerTurn} onChange={v => set({ inputTokensPerTurn: v })} step={100} title="System prompt + conversation history + user message + retrieved context" />
              <NumberField label="Output tokens / turn" value={agent.outputTokensPerTurn} onChange={v => set({ outputTokensPerTurn: v })} step={50} title="Response tokens; for reasoning models include reasoning tokens" />
              <NumberField
                label="Model calls / turn"
                value={agent.modelCallsPerTurn}
                onChange={v => set({ modelCallsPerTurn: v })}
                min={1}
                title="Orchestrator + connected agents / workflow steps invoked per turn — each consumes its own tokens"
              />
              <div className="col-span-1">
                <SliderField label="Prompt cache hit" value={agent.cacheHitPct} onChange={v => set({ cacheHitPct: v })} />
              </div>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              ≈ {breakdown.monthlyTurns.toLocaleString()} turns/mo · {(breakdown.totalTokensIn / 1e6).toFixed(1)}M tokens in · {(breakdown.totalTokensOut / 1e6).toFixed(1)}M out
              {agent.modelCallsPerTurn > 1 && ` · ${agent.modelCallsPerTurn} model calls/turn`}
              {costPerSession > 0 && ` · ${fmt(costPerSession)} / ${runsMode ? 'run' : 'session'}`}
            </p>
          </div>

          <div>
            <button
              type="button"
              onClick={() => setShowCompare(!showCompare)}
              className="mb-2 flex items-center gap-1 text-xs font-semibold tracking-wide text-slate-400 uppercase hover:text-slate-600"
            >
              <svg width="12" height="12" viewBox="0 0 16 16" className={`transition-transform ${showCompare ? 'rotate-90' : ''}`}>
                <path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              Compare models
            </button>
            {showCompare && (
              <div className="overflow-x-auto rounded-lg border border-slate-100">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-400">
                      <th className="py-1.5 pl-3 pr-2 font-medium">Model</th>
                      <th className="py-1.5 pr-2 font-medium">Deployment</th>
                      <th className="py-1.5 pr-2 text-right font-medium">Est. total/mo</th>
                      <th className="py-1.5 pr-3 text-right font-medium">vs. current</th>
                    </tr>
                  </thead>
                  <tbody className="text-slate-700">
                    {modelComparisons.map(({ model: m, estimatedTotal, dep }) => {
                      const isCurrent = m.id === agent.modelId
                      const diff = estimatedTotal - breakdown.total
                      return (
                        <tr
                          key={m.id}
                          className={`border-t border-slate-50 ${isCurrent ? 'bg-azure-50' : 'hover:bg-slate-50'}`}
                        >
                          <td className="py-1.5 pl-3 pr-2 font-medium">
                            {m.name}
                            {isCurrent && <span className="ml-1.5 rounded-full bg-azure-100 px-1.5 py-0.5 text-azure-700">current</span>}
                          </td>
                          <td className="py-1.5 pr-2 text-slate-500">{DEPLOYMENT_LABELS[dep]}</td>
                          <td className="py-1.5 pr-2 text-right tabular-nums">{fmt(estimatedTotal)}</td>
                          <td className={`py-1.5 pr-3 text-right tabular-nums font-medium ${isCurrent ? 'text-slate-400' : diff < 0 ? 'text-emerald-600' : 'text-slate-500'}`}>
                            {isCurrent ? '—' : (diff < 0 ? '' : '+') + fmt(diff)}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
                <p className="px-3 py-2 text-xs text-slate-400">Model-token cost estimated with your current workload settings; tool, runtime, and service costs are unchanged.</p>
              </div>
            )}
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

          <div>
            <button
              type="button"
              onClick={() => setAdvanced(!advanced)}
              className="mb-2 flex items-center gap-1 text-xs font-semibold tracking-wide text-slate-400 uppercase hover:text-slate-600"
            >
              <svg width="12" height="12" viewBox="0 0 16 16" className={`transition-transform ${advanced ? 'rotate-90' : ''}`}>
                <path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              Advanced — memory, connectors, runtime, evaluations
            </button>
            {advanced && (
              <div className="flex flex-col gap-3">
                <div className="rounded-lg border border-slate-100 bg-slate-50/60 p-3">
                  <Toggle
                    label="Long-term memory (preview)"
                    checked={agent.memory.enabled}
                    onChange={enabled => set({ memory: { ...agent.memory, enabled } })}
                    hint="Billed via the underlying chat + embedding models you configure"
                  />
                  {agent.memory.enabled && (
                    <div className="mt-3 grid grid-cols-3 gap-3">
                      <NumberField
                        label="Memory model tokens / turn"
                        value={agent.memory.tokensPerTurn}
                        onChange={tokensPerTurn => set({ memory: { ...agent.memory, tokensPerTurn } })}
                        step={100}
                        title="Extraction + recall tokens, billed at the agent model's rates (≈70% input / 30% output)"
                      />
                      <NumberField
                        label="Embedding tokens / turn"
                        value={agent.memory.embeddingTokensPerTurn}
                        onChange={embeddingTokensPerTurn => set({ memory: { ...agent.memory, embeddingTokensPerTurn } })}
                        step={100}
                      />
                      <NumberField
                        label="Embedding rate"
                        value={agent.memory.embeddingRate}
                        onChange={embeddingRate => set({ memory: { ...agent.memory, embeddingRate } })}
                        step={0.01}
                        suffix="$/1M"
                        title="text-embedding-3-small ≈ $0.02, -3-large ≈ $0.13"
                      />
                    </div>
                  )}
                </div>

                <div className="rounded-lg border border-slate-100 bg-slate-50/60 p-3">
                  <Toggle
                    label="Logic Apps connector actions"
                    checked={agent.logicApps.enabled}
                    onChange={enabled => set({ logicApps: { ...agent.logicApps, enabled } })}
                    hint="Consumption-plan actions triggered by the agent (Outlook, ServiceNow, custom APIs…)"
                  />
                  {agent.logicApps.enabled && (
                    <div className="mt-3 grid grid-cols-3 gap-3">
                      <NumberField
                        label="Actions / turn"
                        value={agent.logicApps.actionsPerTurn}
                        onChange={actionsPerTurn => set({ logicApps: { ...agent.logicApps, actionsPerTurn } })}
                        step={1}
                      />
                    </div>
                  )}
                </div>

                <div className="rounded-lg border border-slate-100 bg-slate-50/60 p-3">
                  <Toggle
                    label="Hosted agent runtime (preview)"
                    checked={agent.hostedRuntime.enabled}
                    onChange={enabled => set({ hostedRuntime: { ...agent.hostedRuntime, enabled } })}
                    hint="Bring-your-own-code agents: CPU + memory billed during active sessions"
                  />
                  {agent.hostedRuntime.enabled && (
                    <div className="mt-3 grid grid-cols-3 gap-3">
                      <SelectField
                        label="Compute tier"
                        value={String(agent.hostedRuntime.vCPU)}
                        onChange={v => {
                          const tier = HOSTED_TIERS.find(t => t.vCPU === Number(v)) ?? HOSTED_TIERS[1]
                          set({ hostedRuntime: { ...agent.hostedRuntime, vCPU: tier.vCPU, memGiB: tier.memGiB } })
                        }}
                      >
                        {HOSTED_TIERS.map(t => (
                          <option key={t.vCPU} value={t.vCPU}>{t.vCPU} vCPU / {t.memGiB} GiB</option>
                        ))}
                      </SelectField>
                      <NumberField
                        label="Active session-hours / mo"
                        value={agent.hostedRuntime.sessionHoursPerMonth}
                        onChange={sessionHoursPerMonth => set({ hostedRuntime: { ...agent.hostedRuntime, sessionHoursPerMonth } })}
                        step={10}
                        title="Total hours of active sessions across all concurrent sandboxes (15-min idle timeout)"
                      />
                    </div>
                  )}
                </div>

                <div className="rounded-lg border border-slate-100 bg-slate-50/60 p-3">
                  <SliderField
                    label="Evaluation / grader overhead"
                    value={agent.evalOverheadPct}
                    onChange={evalOverheadPct => set({ evalOverheadPct })}
                    max={50}
                  />
                  <p className="mt-1 text-xs text-slate-400">Extra model-token spend from continuous evaluations and LLM graders, as % of this agent's model cost</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
