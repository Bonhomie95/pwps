// src/components/services/PackageGrid.jsx
import { Check, Gift } from 'lucide-react'
import { naira } from '../../lib/format'

const SPECS = [
  ['editedPhotos', 'Edited pictures', String],
  ['outfits', 'Outfits', String],
  ['coverageHours', 'Coverage', (hours) => `${hours} ${hours === 1 ? 'hour' : 'hours'}`],
]
const LISTS = [
  ['includes', 'Services included', Check],
  ['benefits', 'Other benefits', Gift],
]

/**
 * A service's packages side by side, for comparing. Every card sits on the same row
 * tracks (subgrid), so price, pictures, outfits and inclusions line up across cards
 * and can be read straight along. `action` renders each card's button.
 */
export default function PackageGrid({ packages, selectedId, action, className = '' }) {
  // Drop whatever no package fills in: a wedding page has no use for an "Outfits" row.
  const specs = SPECS.filter(([key]) => packages.some((pkg) => pkg[key] != null))
  const lists = LISTS.filter(([key]) => packages.some((pkg) => pkg[key].length > 0))

  return (
    <ul
      style={{ maxWidth: `${packages.length * 21}rem` }} // one or two cards don't stretch
      className={`grid gap-4 md:grid-cols-2 ${className}`}
    >
      {packages.map((pkg) => (
        <li
          key={pkg.id}
          style={{ gridRow: `span ${3 + lists.length}` }}
          className={`grid grid-rows-subgrid rounded-lg border p-6 transition-colors ${
            pkg.id === selectedId
              ? 'border-gold bg-gold/8'
              : 'border-line bg-surface hover:border-line-strong'
          }`}
        >
          <div>
            <h3 className="font-display text-[26px]">{pkg.name}</h3>
            <p className="mt-1 text-2xl font-medium tabular-nums text-gold">{naira(pkg.price)}</p>
          </div>

          <dl className="border-t border-line pt-1">
            {specs.map(([key, label, format]) => (
              <div
                key={key}
                className="flex items-baseline justify-between gap-3 border-b border-line py-2.5 text-[13px]"
              >
                <dt className="text-subtle">{label}</dt>
                <dd className="font-medium tabular-nums">
                  {pkg[key] == null ? <span aria-label="Not applicable">—</span> : format(pkg[key])}
                </dd>
              </div>
            ))}
          </dl>

          {lists.map(([key, label, Icon]) => (
            <div key={key} className="pb-2">
              {pkg[key].length > 0 && (
                <>
                  <h4 className="mb-2.5 font-body text-[11px] font-medium uppercase tracking-[0.1em] text-subtle">
                    {label}
                  </h4>
                  <ul className="space-y-2 text-[13px] leading-snug">
                    {pkg[key].map((item) => (
                      <li key={item} className="flex gap-2.5">
                        <Icon size={14} className="mt-0.5 shrink-0 text-gold" aria-hidden="true" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          ))}

          <div className="pt-2">{action(pkg)}</div>
        </li>
      ))}
    </ul>
  )
}
