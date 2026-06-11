import type { ReactNode } from 'react'

export function NumberField(props: {
  label: string
  value: number
  onChange: (v: number) => void
  min?: number
  max?: number
  step?: number
  suffix?: string
  title?: string
}) {
  return (
    <label className="flex flex-col gap-1 text-xs font-medium text-slate-600" title={props.title}>
      <span>{props.label}</span>
      <span className="flex items-center gap-1">
        <input
          type="number"
          className="w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 focus:border-azure-500 focus:outline-none"
          value={Number.isFinite(props.value) ? props.value : 0}
          min={props.min ?? 0}
          max={props.max}
          step={props.step ?? 1}
          onChange={e => props.onChange(Number(e.target.value))}
        />
        {props.suffix && <span className="shrink-0 text-slate-400">{props.suffix}</span>}
      </span>
    </label>
  )
}

export function SliderField(props: {
  label: string
  value: number
  onChange: (v: number) => void
  min?: number
  max?: number
  step?: number
  suffix?: string
}) {
  const { min = 0, max = 100, step = 1 } = props
  return (
    <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
      <span className="flex justify-between">
        <span>{props.label}</span>
        <span className="tabular-nums text-slate-900">{props.value}{props.suffix ?? '%'}</span>
      </span>
      <input
        type="range"
        className="accent-azure-600"
        value={props.value}
        min={min}
        max={max}
        step={step}
        onChange={e => props.onChange(Number(e.target.value))}
      />
    </label>
  )
}

export function SelectField(props: {
  label: string
  value: string
  onChange: (v: string) => void
  children: ReactNode
}) {
  return (
    <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
      <span>{props.label}</span>
      <select
        className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 focus:border-azure-500 focus:outline-none"
        value={props.value}
        onChange={e => props.onChange(e.target.value)}
      >
        {props.children}
      </select>
    </label>
  )
}

export function Toggle(props: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700" title={props.hint}>
      <button
        type="button"
        role="switch"
        aria-checked={props.checked}
        onClick={() => props.onChange(!props.checked)}
        className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${props.checked ? 'bg-azure-600' : 'bg-slate-300'}`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${props.checked ? 'translate-x-4' : ''}`}
        />
      </button>
      {props.label}
    </label>
  )
}
