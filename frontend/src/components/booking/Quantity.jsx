import { Minus, Plus } from 'lucide-react'

const BUTTON =
  'flex size-11 items-center justify-center rounded-sm border border-line text-cream transition-colors hover:border-gold hover:text-gold disabled:cursor-default disabled:border-surface-3 disabled:text-line-strong'

export default function Quantity({ name, value, onChange }) {
  return (
    <div role="group" aria-label={`How many: ${name}`} className="flex shrink-0 items-center">
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        disabled={value === 0}
        aria-label={`One less: ${name}`}
        className={BUTTON}
      >
        <Minus size={14} />
      </button>
      <span aria-live="polite" className="w-9 text-center text-[15px] tabular-nums">
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={value === 50} // the most the API accepts
        aria-label={`One more: ${name}`}
        className={BUTTON}
      >
        <Plus size={14} />
      </button>
    </div>
  )
}
