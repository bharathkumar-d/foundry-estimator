import { useState } from 'react'
import { SERVICE_CATALOG } from '../data/pricing'
import { formatMoney } from '../lib/calculator'
import type { ServiceLine } from '../lib/types'

export function ServicesPanel(props: {
  services: ServiceLine[]
  currencySymbol: string
  currencyRate: number
  onChange: (s: ServiceLine[]) => void
}) {
  const [pick, setPick] = useState('')

  const add = (catalogId: string) => {
    if (catalogId === 'custom') {
      props.onChange([...props.services, {
        id: `custom-${Date.now()}`,
        name: 'Custom line item',
        unit: 'unit/month',
        rate: 0,
        qty: 1,
      }])
    } else {
      const item = SERVICE_CATALOG.find(s => s.id === catalogId)
      if (!item) return
      props.onChange([...props.services, {
        id: `${item.id}-${Date.now()}`,
        name: item.name,
        unit: item.unit,
        rate: item.defaultRate,
        qty: item.defaultQty,
      }])
    }
    setPick('')
  }

  const update = (id: string, patch: Partial<ServiceLine>) =>
    props.onChange(props.services.map(s => (s.id === id ? { ...s, ...patch } : s)))

  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <header className="border-b border-slate-100 px-4 py-3">
        <h3 className="text-sm font-semibold text-slate-900">Supporting Azure services</h3>
        <p className="text-xs text-slate-400">Optional infrastructure around your agents — knowledge indexes, state storage, hosting, observability</p>
      </header>
      <div className="flex flex-col gap-2 p-4">
        {props.services.map(s => (
          <div key={s.id} className="grid grid-cols-[1fr_5rem_6rem_6rem_auto] items-center gap-2 text-sm">
            <input
              className="rounded-md border border-slate-200 px-2 py-1.5 text-sm focus:border-azure-500 focus:outline-none"
              value={s.name}
              onChange={e => update(s.id, { name: e.target.value })}
              aria-label="Service name"
            />
            <input
              type="number"
              className="rounded-md border border-slate-200 px-2 py-1.5 text-right text-sm tabular-nums focus:border-azure-500 focus:outline-none"
              value={s.qty}
              min={0}
              onChange={e => update(s.id, { qty: Number(e.target.value) })}
              aria-label="Quantity"
            />
            <span className="truncate text-xs text-slate-400" title={`× $${s.rate} per ${s.unit}`}>× ${s.rate} / {s.unit}</span>
            <span className="text-right text-sm font-medium tabular-nums">
              {formatMoney(s.qty * s.rate, props.currencySymbol, props.currencyRate)}
            </span>
            <button
              type="button"
              onClick={() => props.onChange(props.services.filter(x => x.id !== s.id))}
              className="rounded-md px-2 py-1 text-xs text-red-500 hover:bg-red-50"
              title="Remove service"
            >
              ✕
            </button>
          </div>
        ))}
        {props.services.length === 0 && (
          <p className="text-xs text-slate-400">No supporting services added.</p>
        )}
        <select
          className="mt-1 w-full rounded-md border border-dashed border-slate-300 bg-slate-50 px-2 py-2 text-sm text-slate-600 focus:border-azure-500 focus:outline-none"
          value={pick}
          onChange={e => add(e.target.value)}
        >
          <option value="" disabled>+ Add a service…</option>
          {SERVICE_CATALOG.map(s => (
            <option key={s.id} value={s.id}>{s.name}{s.note ? ` — ${s.note}` : ''}</option>
          ))}
          <option value="custom">Custom line item…</option>
        </select>
      </div>
    </section>
  )
}
