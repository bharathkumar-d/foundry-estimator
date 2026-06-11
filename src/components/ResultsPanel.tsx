import { useState } from 'react'
import { formatMoney, formatQty } from '../lib/calculator'
import { downloadCsv } from '../lib/export'
import { shareUrl } from '../lib/share'
import type { Scenario, ScenarioBreakdown } from '../lib/types'

const CATEGORY_COLORS: Record<string, string> = {
  model: 'bg-azure-600',
  tool: 'bg-emerald-500',
  runtime: 'bg-violet-500',
  service: 'bg-amber-500',
}

export function ResultsPanel(props: {
  scenario: Scenario
  breakdown: ScenarioBreakdown
  onCurrency: (symbol: string, rate: number) => void
}) {
  const { breakdown: b, scenario } = props
  const [copied, setCopied] = useState(false)
  const [showLines, setShowLines] = useState(false)

  const fmt = (v: number) => formatMoney(v, scenario.currencySymbol, scenario.currencyRate)

  const byCategory = { model: 0, tool: 0, runtime: 0, service: b.servicesTotal }
  for (const a of b.agents) {
    for (const l of a.lines) byCategory[l.category as 'model' | 'tool' | 'runtime'] += l.cost
  }
  const total = Math.max(b.grandTotal, 1e-9)

  const copyLink = async () => {
    const url = shareUrl(scenario)
    try {
      await navigator.clipboard.writeText(url)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = url
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      ta.remove()
    }
    window.history.replaceState(null, '', url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <aside className="flex flex-col gap-4">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-xs font-semibold tracking-wide text-slate-400 uppercase">Estimated monthly cost</h2>
        <p className="mt-1 text-4xl font-bold tabular-nums text-slate-900">{fmt(b.grandTotal)}</p>
        <p className="text-xs text-slate-400">≈ {fmt(b.grandTotal * 12)} / year · estimates only, not a quote</p>

        <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-slate-100" role="img" aria-label="Cost split by category">
          {(['model', 'tool', 'runtime', 'service'] as const).map(c =>
            byCategory[c] > 0 ? (
              <div key={c} className={CATEGORY_COLORS[c]} style={{ width: `${(byCategory[c] / total) * 100}%` }} title={`${c}: ${fmt(byCategory[c])}`} />
            ) : null,
          )}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
          <Legend color="bg-azure-600" label={`Model inference ${fmt(byCategory.model)}`} />
          <Legend color="bg-emerald-500" label={`Agent tools ${fmt(byCategory.tool)}`} />
          {byCategory.runtime > 0 && <Legend color="bg-violet-500" label={`Hosted runtime ${fmt(byCategory.runtime)}`} />}
          <Legend color="bg-amber-500" label={`Services ${fmt(byCategory.service)}`} />
        </div>

        <div className="mt-4 flex flex-col gap-1.5 border-t border-slate-100 pt-3 text-sm">
          {b.agents.map(a => (
            <div key={a.agentId} className="flex justify-between">
              <span className="truncate text-slate-600">{a.agentName}</span>
              <span className="font-medium tabular-nums">{fmt(a.total)}</span>
            </div>
          ))}
          {b.servicesTotal > 0 && (
            <div className="flex justify-between">
              <span className="text-slate-600">Supporting services</span>
              <span className="font-medium tabular-nums">{fmt(b.servicesTotal)}</span>
            </div>
          )}
        </div>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={copyLink}
            className="flex-1 rounded-lg bg-azure-600 px-3 py-2 text-sm font-medium text-white hover:bg-azure-700"
          >
            {copied ? '✓ Link copied' : 'Copy share link'}
          </button>
          <button
            type="button"
            onClick={() => downloadCsv(b)}
            className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Download CSV
          </button>
        </div>

        <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
          <span>Currency:</span>
          <input
            className="w-10 rounded-md border border-slate-200 px-1.5 py-1 text-center focus:border-azure-500 focus:outline-none"
            value={scenario.currencySymbol}
            onChange={e => props.onCurrency(e.target.value || '$', scenario.currencyRate)}
            aria-label="Currency symbol"
          />
          <span>1 USD =</span>
          <input
            type="number"
            className="w-20 rounded-md border border-slate-200 px-1.5 py-1 tabular-nums focus:border-azure-500 focus:outline-none"
            value={scenario.currencyRate}
            min={0}
            step={0.01}
            onChange={e => props.onCurrency(scenario.currencySymbol, Number(e.target.value) || 1)}
            aria-label="Currency conversion rate"
          />
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <button
          type="button"
          onClick={() => setShowLines(!showLines)}
          className="flex w-full items-center gap-2 px-4 py-3 text-sm font-semibold text-slate-900"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" className={`text-slate-400 transition-transform ${showLines ? 'rotate-90' : ''}`}>
            <path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          Line items
        </button>
        {showLines && (
          <div className="overflow-x-auto border-t border-slate-100 px-4 pb-4">
            <table className="mt-2 w-full text-left text-xs">
              <thead>
                <tr className="text-slate-400">
                  <th className="py-1 pr-2 font-medium">Item</th>
                  <th className="py-1 pr-2 text-right font-medium">Qty</th>
                  <th className="py-1 pr-2 text-right font-medium">Rate</th>
                  <th className="py-1 text-right font-medium">Cost</th>
                </tr>
              </thead>
              <tbody className="text-slate-700">
                {[...b.agents.flatMap(a => a.lines), ...b.serviceLines].map((l, i) => (
                  <tr key={i} className="border-t border-slate-50">
                    <td className="py-1.5 pr-2">
                      {l.agentName && <span className="text-slate-400">{l.agentName} · </span>}
                      {l.label}
                    </td>
                    <td className="py-1.5 pr-2 text-right tabular-nums whitespace-nowrap">{formatQty(l.qty)} {l.unit}</td>
                    <td className="py-1.5 pr-2 text-right tabular-nums">${l.rate}</td>
                    <td className="py-1.5 text-right font-medium tabular-nums">{fmt(l.cost)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </aside>
  )
}

function Legend(props: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`h-2.5 w-2.5 rounded-sm ${props.color}`} />
      {props.label}
    </span>
  )
}
