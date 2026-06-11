import { useMemo, useState } from 'react'
import { AgentCard } from './components/AgentCard'
import { RateEditor } from './components/RateEditor'
import { ResultsPanel } from './components/ResultsPanel'
import { ServicesPanel } from './components/ServicesPanel'
import { blankAgent, PRESETS } from './data/presets'
import { DEFAULT_TOOL_RATES, PRICING_LAST_UPDATED, PRICING_SOURCES } from './data/pricing'
import { calculateScenario } from './lib/calculator'
import { scenarioFromUrl } from './lib/share'
import type { AgentConfig, Scenario } from './lib/types'

let nextId = 1
const newId = () => `agent-${Date.now()}-${nextId++}`

function defaultScenario(): Scenario {
  return {
    agents: [{ id: newId(), ...PRESETS[0].config }],
    services: [],
    toolRates: { ...DEFAULT_TOOL_RATES },
    rateOverrides: {},
    currencyRate: 1,
    currencySymbol: '$',
  }
}

export default function App() {
  const [scenario, setScenario] = useState<Scenario>(() => scenarioFromUrl() ?? defaultScenario())
  const breakdown = useMemo(() => calculateScenario(scenario), [scenario])

  const set = (patch: Partial<Scenario>) => setScenario(s => ({ ...s, ...patch }))

  const updateAgent = (a: AgentConfig) =>
    set({ agents: scenario.agents.map(x => (x.id === a.id ? a : x)) })

  const addAgent = (presetId?: string) => {
    const preset = PRESETS.find(p => p.id === presetId)
    set({ agents: [...scenario.agents, { id: newId(), ...(preset ? preset.config : blankAgent()) }] })
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-5">
          <h1 className="text-xl font-bold text-slate-900">
            Microsoft Foundry <span className="text-azure-600">Agent Cost Estimator</span>
          </h1>
          <p className="text-sm text-slate-500">
            Estimate monthly costs for agents built on Foundry Agent Service — model tokens, agent tools, and supporting Azure services.
            <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">Unofficial · rates updated {PRICING_LAST_UPDATED}</span>
          </p>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 py-6 lg:grid-cols-[1fr_24rem]">
        <div className="flex flex-col gap-4">
          {scenario.agents.map(agent => (
            <AgentCard
              key={agent.id}
              agent={agent}
              breakdown={breakdown.agents.find(a => a.agentId === agent.id)!}
              currencySymbol={scenario.currencySymbol}
              currencyRate={scenario.currencyRate}
              onChange={updateAgent}
              onDuplicate={() =>
                set({
                  agents: [...scenario.agents, { ...agent, id: newId(), name: `${agent.name} (copy)` }],
                })}
              onRemove={() => set({ agents: scenario.agents.filter(x => x.id !== agent.id) })}
              canRemove={scenario.agents.length > 1}
            />
          ))}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => addAgent()}
              className="rounded-lg border border-dashed border-azure-500 px-4 py-2 text-sm font-medium text-azure-600 hover:bg-azure-50"
            >
              + Add agent
            </button>
            <span className="text-xs text-slate-400">or from a template:</span>
            {PRESETS.map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => addAgent(p.id)}
                title={p.description}
                className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-600 hover:border-azure-500 hover:text-azure-600"
              >
                {p.name}
              </button>
            ))}
          </div>

          <ServicesPanel
            services={scenario.services}
            currencySymbol={scenario.currencySymbol}
            currencyRate={scenario.currencyRate}
            onChange={services => set({ services })}
          />

          <RateEditor
            agents={scenario.agents}
            toolRates={scenario.toolRates}
            overrides={scenario.rateOverrides}
            onToolRates={toolRates => set({ toolRates })}
            onOverrides={rateOverrides => set({ rateOverrides })}
          />
        </div>

        <div className="lg:sticky lg:top-6 lg:self-start">
          <ResultsPanel
            scenario={scenario}
            breakdown={breakdown}
            onCurrency={(currencySymbol, currencyRate) => set({ currencySymbol, currencyRate })}
          />
        </div>
      </main>

      <footer className="mx-auto max-w-6xl px-4 pb-8 text-xs text-slate-400">
        <p>
          This is an unofficial, community-built estimator. Figures are USD list-price estimates only — actual billing depends on
          your usage, region, agreement, and current Microsoft pricing. Always validate with official sources:
        </p>
        <p className="mt-1 flex flex-wrap gap-x-4">
          {PRICING_SOURCES.map(s => (
            <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="text-azure-600 hover:underline">
              {s.label} ↗
            </a>
          ))}
        </p>
      </footer>
    </div>
  )
}
