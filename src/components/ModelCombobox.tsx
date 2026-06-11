import { useEffect, useMemo, useRef, useState } from 'react'
import { CUSTOM_MODEL_ID, MODELS, getModel } from '../data/pricing'

interface Option {
  id: string
  name: string
  family: string
}

const CUSTOM_OPTION: Option = { id: CUSTOM_MODEL_ID, name: 'Custom model (enter your own rates)', family: 'Custom' }

/** Searchable model picker: type to filter the catalog; always offers a custom-rates escape hatch. */
export function ModelCombobox(props: {
  label: string
  value: string
  customName?: string
  onChange: (modelId: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [highlighted, setHighlighted] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  const selectedName = props.value === CUSTOM_MODEL_ID
    ? (props.customName || 'Custom model')
    : (getModel(props.value)?.name ?? props.value)

  const options = useMemo<Option[]>(() => {
    const q = query.trim().toLowerCase()
    const matches = MODELS
      .filter(m => !q || m.name.toLowerCase().includes(q) || m.family.toLowerCase().includes(q) || m.id.includes(q))
      .map(m => ({ id: m.id, name: m.name, family: m.family }))
    return [...matches, CUSTOM_OPTION]
  }, [query])

  useEffect(() => {
    if (!open) return
    const onDocClick = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [open])

  useEffect(() => {
    setHighlighted(0)
  }, [query, open])

  useEffect(() => {
    listRef.current?.querySelector('[data-highlighted="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [highlighted])

  const pick = (id: string) => {
    props.onChange(id)
    setOpen(false)
    setQuery('')
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setOpen(true)
      e.preventDefault()
      return
    }
    if (!open) return
    if (e.key === 'ArrowDown') {
      setHighlighted(h => Math.min(h + 1, options.length - 1))
      e.preventDefault()
    } else if (e.key === 'ArrowUp') {
      setHighlighted(h => Math.max(h - 1, 0))
      e.preventDefault()
    } else if (e.key === 'Enter') {
      if (options[highlighted]) pick(options[highlighted].id)
      e.preventDefault()
    } else if (e.key === 'Escape') {
      setOpen(false)
      setQuery('')
    }
  }

  // Group consecutive options by family for headers
  const grouped = useMemo(() => {
    const groups: { family: string; items: { option: Option; index: number }[] }[] = []
    options.forEach((option, index) => {
      const last = groups[groups.length - 1]
      if (last && last.family === option.family) last.items.push({ option, index })
      else groups.push({ family: option.family, items: [{ option, index }] })
    })
    return groups
  }, [options])

  return (
    <div ref={rootRef} className="relative flex flex-col gap-1 text-xs font-medium text-slate-600">
      <span>{props.label}</span>
      <input
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-label={props.label}
        className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 focus:border-azure-500 focus:outline-none"
        placeholder="Type to search models…"
        value={open ? query : selectedName}
        onFocus={() => setOpen(true)}
        onChange={e => {
          setQuery(e.target.value)
          setOpen(true)
        }}
        onKeyDown={onKeyDown}
      />
      {open && (
        <ul
          ref={listRef}
          role="listbox"
          className="absolute top-full z-20 mt-1 max-h-72 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
        >
          {grouped.map(group => (
            <li key={group.family}>
              <div className="px-3 py-1 text-[10px] font-semibold tracking-wide text-slate-400 uppercase">{group.family}</div>
              <ul>
                {group.items.map(({ option, index }) => (
                  <li
                    key={option.id}
                    role="option"
                    aria-selected={option.id === props.value}
                    data-highlighted={index === highlighted}
                    onMouseEnter={() => setHighlighted(index)}
                    onMouseDown={e => {
                      e.preventDefault()
                      pick(option.id)
                    }}
                    className={`cursor-pointer px-3 py-1.5 text-sm ${
                      index === highlighted ? 'bg-azure-50 text-azure-700' : 'text-slate-700'
                    } ${option.id === props.value ? 'font-semibold' : ''}`}
                  >
                    {option.name}
                  </li>
                ))}
              </ul>
            </li>
          ))}
          {options.length === 1 && (
            <li className="px-3 py-1.5 text-xs text-slate-400">No catalog match — pick “Custom model” to enter your own rates.</li>
          )}
        </ul>
      )}
    </div>
  )
}
