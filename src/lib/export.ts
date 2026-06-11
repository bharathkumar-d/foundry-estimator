import type { ScenarioBreakdown } from './types'

export function breakdownToJson(b: ScenarioBreakdown): string {
  return JSON.stringify({
    generatedAt: new Date().toISOString(),
    grandTotal: round(b.grandTotal, 4),
    agentsTotal: round(b.agentsTotal, 4),
    servicesTotal: round(b.servicesTotal, 4),
    agents: b.agents.map(a => ({
      name: a.agentName,
      total: round(a.total, 4),
      monthlyTurns: a.monthlyTurns,
      totalTokensIn: a.totalTokensIn,
      totalTokensOut: a.totalTokensOut,
      lines: a.lines.map(l => ({ ...l, qty: round(l.qty, 6), cost: round(l.cost, 4) })),
    })),
    serviceLines: b.serviceLines.map(l => ({ ...l, cost: round(l.cost, 4) })),
  }, null, 2)
}

export function downloadJson(b: ScenarioBreakdown): void {
  const blob = new Blob([breakdownToJson(b)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'foundry-agent-estimate.json'
  a.click()
  URL.revokeObjectURL(url)
}

export function breakdownToCsv(b: ScenarioBreakdown): string {
  const rows: string[][] = [
    ['Agent / Section', 'Category', 'Line item', 'Quantity', 'Unit', 'Rate (USD)', 'Monthly cost (USD)'],
  ]
  for (const agent of b.agents) {
    for (const l of agent.lines) {
      rows.push([agent.agentName, l.category, l.label, String(round(l.qty, 6)), l.unit, String(l.rate), String(round(l.cost, 4))])
    }
    rows.push([agent.agentName, '', 'Agent subtotal', '', '', '', String(round(agent.total, 2))])
  }
  for (const l of b.serviceLines) {
    rows.push(['Supporting services', l.category, l.label, String(round(l.qty, 6)), l.unit, String(l.rate), String(round(l.cost, 4))])
  }
  rows.push(['Supporting services', '', 'Services subtotal', '', '', '', String(round(b.servicesTotal, 2))])
  rows.push(['TOTAL', '', 'Estimated monthly total', '', '', '', String(round(b.grandTotal, 2))])
  return rows.map(r => r.map(csvEscape).join(',')).join('\r\n')
}

export function downloadCsv(b: ScenarioBreakdown): void {
  const blob = new Blob([breakdownToCsv(b)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'foundry-agent-estimate.csv'
  a.click()
  URL.revokeObjectURL(url)
}

function csvEscape(v: string): string {
  return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v
}

function round(v: number, d: number): number {
  const f = 10 ** d
  return Math.round(v * f) / f
}
