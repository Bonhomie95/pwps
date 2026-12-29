// src/components/booking/Cart.jsx — everything the client picked, and the first place
// prices are added up.
import { format, parseISO } from 'date-fns'
import { Link } from 'react-router-dom'
import { bookingTitle, naira } from '../../lib/format'
import Quantity from './Quantity'

function Change({ what, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Change ${what}`}
      className="-my-2 shrink-0 py-2 text-[13px] text-gold underline-offset-4 hover:underline"
    >
      Change
    </button>
  )
}

/**
 * `extras` are the chosen ones, each with its `quantity`. `onChange` is given the name of
 * the step to go back to.
 */
export default function Cart({
  service, selectedPackage, sessionPrice, extras, onQuantity, date, slot, client, onChange, canAddExtras,
}) {
  const { peak } = slot // what this hour adds or takes off, if anything
  const total = Math.max(
    0,
    extras.reduce((sum, extra) => sum + extra.price * extra.quantity, sessionPrice + (peak?.price ?? 0)),
  )
  const coverage = selectedPackage?.coverageHours

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1.6fr_1fr]">
      <section className="panel" aria-labelledby="cart-picks">
        <h3 id="cart-picks" className="border-b border-line px-5 py-4 font-display text-xl sm:px-6">
          What you picked
        </h3>
        <ul className="px-5 sm:px-6">
          <li className="flex items-start justify-between gap-4 border-b border-line py-5">
            <div>
              <p className="mb-1.5">{bookingTitle({ service, package: selectedPackage })}</p>
              <Change
                what="service or package"
                onClick={() => onChange(selectedPackage ? 'Package' : 'Service')}
              />
            </div>
            <p className="tabular-nums">{naira(sessionPrice)}</p>
          </li>

          {peak && (
            <li className="flex items-start justify-between gap-4 border-b border-line py-4">
              <div>
                <p className="mb-1.5">
                  {peak.name} <span className="text-subtle">({slot.startTime})</span>
                </p>
                <Change what="time" onClick={() => onChange('Date & Time')} />
              </div>
              <p className="tabular-nums">{naira(peak.price)}</p>
            </li>
          )}

          {extras.map((extra) => (
            <li
              key={extra.id}
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-line py-4"
            >
              <div className="min-w-0 flex-1 basis-40">
                <p>{extra.name}</p>
                <p className="text-[13px] text-subtle tabular-nums">{naira(extra.price)} each</p>
              </div>
              <Quantity
                name={extra.name}
                value={extra.quantity}
                onChange={(quantity) => onQuantity(extra.id, quantity)}
              />
              <p className="min-w-20 text-right tabular-nums">{naira(extra.price * extra.quantity)}</p>
            </li>
          ))}

          {canAddExtras && (
            <li className="border-b border-line py-3">
              <button
                type="button"
                onClick={() => onChange('Extras')}
                className="py-1 text-[13px] text-gold underline-offset-4 hover:underline"
              >
                {extras.length ? 'Change extras' : 'Add extras'}
              </button>
            </li>
          )}
        </ul>
        <p className="flex items-baseline justify-between gap-4 px-5 py-5 sm:px-6">
          <span className="font-display text-xl">Total</span>
          <span aria-live="polite" className="text-2xl font-medium tabular-nums text-gold">
            {naira(total)}
          </span>
        </p>
      </section>

      <div className="grid gap-5">
        <section className="panel p-5 sm:p-6" aria-labelledby="cart-when">
          <div className="mb-3 flex items-baseline justify-between gap-4">
            <h3 id="cart-when" className="font-display text-xl">
              When
            </h3>
            <Change what="date or time" onClick={() => onChange('Date & Time')} />
          </div>
          <p className="text-sm">{format(parseISO(date), 'EEEE, d MMMM yyyy')}</p>
          <p className="text-sm text-subtle">
            {coverage
              ? `From ${slot.startTime}, ${coverage} ${coverage === 1 ? 'hour' : 'hours'}`
              : slot.label}
          </p>
        </section>

        <section className="panel p-5 sm:p-6" aria-labelledby="cart-who">
          <div className="mb-3 flex items-baseline justify-between gap-4">
            <h3 id="cart-who" className="font-display text-xl">
              Your details
            </h3>
            <Change what="your details" onClick={() => onChange('Your Details')} />
          </div>
          <p className="text-sm">
            {client.firstName} {client.lastName}
          </p>
          <p className="break-words text-sm text-subtle">{client.email}</p>
          <p className="text-sm text-subtle">{client.phone}</p>
          {client.notes && <p className="mt-2 text-sm text-subtle">“{client.notes}”</p>}
        </section>

        <p className="text-[13px] leading-relaxed text-subtle">
          You pay nothing on this page. Book first, then get our payment details on WhatsApp: your
          payment confirms the booking.{' '}
          <Link
            to="/policies"
            target="_blank"
            className="text-gold underline underline-offset-4 hover:text-gold-light"
          >
            Read our studio policies
          </Link>
        </p>
      </div>
    </div>
  )
}
