// src/pages/BookingPage.jsx
import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import toast from 'react-hot-toast'
import { CheckCircle } from 'lucide-react'
import { apiErrorMessage, bookingAPI, extraAPI, serviceAPI } from '../lib/api'
import { bookingTitle } from '../lib/format'
import { useAuthStore } from '../store/authStore'
import Cart from '../components/booking/Cart'
import Quantity from '../components/booking/Quantity'
import SlotPicker from '../components/booking/SlotPicker'
import PackageGrid from '../components/services/PackageGrid'
import ErrorState from '../components/ui/ErrorState'
import PageMeta from '../components/ui/PageMeta'
import Spinner, { PageLoader } from '../components/ui/Spinner'

const schema = z.object({
  firstName: z.string().trim().min(1, 'First name is required'),
  lastName: z.string().trim().min(1, 'Last name is required'),
  email: z.string().trim().email('Enter a valid email address'),
  phone: z.string().trim().min(7, 'Enter a valid phone number'),
  notes: z.string().max(2000, 'Please keep this to 2,000 characters').optional(),
})

const DETAIL_FIELDS = [
  { name: 'firstName', label: 'First Name', autoComplete: 'given-name' },
  { name: 'lastName', label: 'Last Name', autoComplete: 'family-name' },
  { name: 'email', label: 'Email Address', autoComplete: 'email', type: 'email', wide: true },
  { name: 'phone', label: 'Phone Number', autoComplete: 'tel', type: 'tel', wide: true },
]

// Changing step remounts this, which replays its entrance. Deliberately no `exit` +
// AnimatePresence: coordinating an exit before the next panel mounts left the incoming
// step stuck at opacity 0.
function Step({ title, intro, takeFocus, children }) {
  const headingRef = useRef(null)

  // The button that was pressed is gone; without this, screen readers start over.
  useEffect(() => {
    if (takeFocus) headingRef.current.focus({ preventScroll: true })
  }, [takeFocus])

  return (
    <motion.section initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}>
      <h2 ref={headingRef} tabIndex={-1} className="mb-2 font-display text-[28px] outline-none">
        {title}
      </h2>
      <p className="mb-7 text-sm text-subtle">{intro}</p>
      {children}
    </motion.section>
  )
}

export default function BookingPage() {
  const user = useAuthStore((s) => s.user)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  // Links from the services pages carry ?service=<id>, plus &package=<id> once one is chosen.
  const [searchParams] = useSearchParams()
  const [serviceId, setServiceId] = useState(() => searchParams.get('service'))
  const [packageId, setPackageId] = useState(() => searchParams.get('package'))
  const [quantities, setQuantities] = useState({}) // extra id → how many
  const [when, setWhen] = useState({ date: null, slot: null })
  const [visitedStep, setVisitedStep] = useState(null)

  const { register, handleSubmit, getValues, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      firstName: user?.firstName ?? '',
      lastName: user?.lastName ?? '',
      email: user?.email ?? '',
      phone: user?.phone ?? '',
      notes: '',
    },
  })

  const servicesQuery = useQuery({ queryKey: ['services'], queryFn: serviceAPI.getAll })
  const extrasQuery = useQuery({ queryKey: ['extras'], queryFn: extraAPI.getAll })
  const services = servicesQuery.data?.services ?? []
  const extras = extrasQuery.data?.extras ?? []

  const service = services.find((s) => s.id === serviceId)
  // Looked up in the chosen service, so switching service drops the other one's package.
  const packages = service?.packages ?? []
  const selectedPackage = packages.find((pkg) => pkg.id === packageId)
  const chosenExtras = extras
    .filter((extra) => quantities[extra.id] > 0)
    .map((extra) => ({ ...extra, quantity: quantities[extra.id] }))
  const setQuantity = (id, quantity) => setQuantities((all) => ({ ...all, [id]: quantity }))

  // Before a service is picked, count the Package step if any service would need it:
  // the stepper then rarely changes length.
  const hasPackageStep = service ? packages.length > 0 : services.some((s) => s.packages?.length)
  const afterPackage = extras.length ? 'Extras' : 'Date & Time'
  const steps = [
    'Service',
    ...(hasPackageStep ? ['Package'] : []),
    ...(extras.length ? ['Extras'] : []),
    'Date & Time',
    'Your Details',
    'Cart',
  ]

  // Until the client moves, stand at the first step their link left open.
  const step =
    visitedStep ??
    (!service ? 'Service' : packages.length && !selectedPackage ? 'Package' : afterPackage)
  const stepIndex = steps.indexOf(step)

  const goTo = (name) => {
    setVisitedStep(name)
    // Four packages stack tall on a phone; the shorter next step would open at its end.
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  const goBack = () => goTo(steps[stepIndex - 1])

  const chooseService = (chosen) => {
    if (chosen.id !== serviceId) setWhen({ date: null, slot: null }) // days fill per service
    setServiceId(chosen.id)
    goTo(chosen.packages?.length ? 'Package' : afterPackage)
  }

  const mutation = useMutation({
    mutationFn: bookingAPI.create,
    onSuccess: (data) => navigate(`/booking/confirmed/${data.booking.bookingRef}`),
    onError: (error) => {
      toast.error(apiErrorMessage(error, 'Booking failed. Please try again.'))
      // A 409 means someone else took the slot while this form was open.
      if (error?.response?.status === 409) {
        setWhen(({ date }) => ({ date, slot: null }))
        goTo('Date & Time')
      }
    },
    // Booked or refused, what this page knows of prices and free hours is now out of date.
    onSettled: () => {
      queryClient.invalidateQueries() // not returned: the action would last until all is reloaded
    },
  })

  const submitBooking = (values) =>
    mutation.mutate({
      serviceId,
      packageId: selectedPackage?.id,
      extras: chosenExtras.map(({ id, quantity }) => ({ id, quantity })),
      scheduledDate: when.date,
      startTime: when.slot.startTime,
      ...values,
    })

  const backButton = (
    <button type="button" onClick={goBack} className="btn btn-ghost btn-sm min-h-11">
      Back
    </button>
  )

  return (
    <div className="min-h-screen pt-25">
      <PageMeta
        title="Book a Shoot"
        description="Reserve a session at Prince White Photography Studio in Lagos. Choose your service and package, add extras, and pick a free date and time."
      />

      <div className="container-page max-w-4xl pb-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-12 pt-10"
        >
          <span className="badge badge-gold mb-4">Reserve Your Session</span>
          <h1 className="display text-[clamp(2.25rem,5vw,3.75rem)]">
            Book a <em className="not-italic text-gold italic">Shoot</em>
          </h1>
        </motion.div>

        {servicesQuery.isPending || extrasQuery.isPending ? (
          <PageLoader label="Loading our services…" />
        ) : servicesQuery.isError ? (
          <ErrorState
            message={apiErrorMessage(servicesQuery.error)}
            onRetry={servicesQuery.refetch}
          />
        ) : (
          <>
            {/* Stepper */}
            <ol className="mb-12 flex">
              {steps.map((label, index) => (
                <li key={label} className="relative flex flex-1 flex-col items-center">
                  <span
                    aria-current={index === stepIndex ? 'step' : undefined}
                    className={`flex size-8 items-center justify-center rounded-full text-[13px] font-medium transition-colors ${
                      index <= stepIndex
                        ? 'bg-gold text-ink'
                        : 'border border-line-strong bg-surface-3 text-subtle'
                    }`}
                  >
                    {index < stepIndex ? <CheckCircle size={16} /> : index + 1}
                  </span>
                  <p
                    className={`mt-1.5 text-center text-[11px] leading-tight ${
                      index <= stepIndex ? 'text-cream' : 'text-subtle'
                    }`}
                  >
                    {label}
                  </p>
                  {/* Out of the flow, so circles stay level however the labels wrap */}
                  {index < steps.length - 1 && (
                    <span
                      className={`absolute left-[calc(50%+1.25rem)] right-[calc(-50%+1.25rem)] top-4 h-px transition-colors ${
                        index < stepIndex ? 'bg-gold' : 'bg-line'
                      }`}
                    />
                  )}
                </li>
              ))}
            </ol>

            {step === 'Service' && (
              <Step
                key={step}
                title="Choose a Service"
                intro="What kind of shoot would you like?"
                takeFocus={Boolean(visitedStep)}
              >
                <div className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-3">
                  {services.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => chooseService(option)}
                      aria-pressed={option.id === serviceId}
                      className={`rounded-sm border p-5 text-left transition-colors ${
                        option.id === serviceId
                          ? 'border-gold bg-gold/15'
                          : 'border-line bg-surface hover:border-gold'
                      }`}
                    >
                      <span className="mb-1 block font-display text-lg">{option.name}</span>
                      <span className="block text-xs leading-relaxed text-subtle">
                        {option.description}
                      </span>
                    </button>
                  ))}
                </div>
              </Step>
            )}

            {step === 'Package' && (
              <Step
                key={step}
                title="Choose a Package"
                intro={`Compare the ${service.name} packages and pick the one that suits you.`}
                takeFocus={Boolean(visitedStep)}
              >
                <PackageGrid
                  packages={packages}
                  selectedId={selectedPackage?.id}
                  action={(pkg) => (
                    <button
                      type="button"
                      onClick={() => {
                        setPackageId(pkg.id)
                        goTo(afterPackage)
                      }}
                      className={`btn w-full !px-4 ${
                        pkg.id === selectedPackage?.id ? 'btn-gold' : 'btn-outline'
                      }`}
                    >
                      {pkg.id === selectedPackage?.id ? 'Continue with' : 'Choose'} {pkg.name}
                    </button>
                  )}
                />
                <div className="mt-8">{backButton}</div>
              </Step>
            )}

            {step === 'Extras' && (
              <Step
                key={step}
                title="Add Extras"
                intro="Optional. You'll see what everything costs in your cart, before you book."
                takeFocus={Boolean(visitedStep)}
              >
                <ul className="grid gap-3 sm:grid-cols-2">
                  {extras.map((extra) => (
                    <li
                      key={extra.id}
                      className={`flex items-center justify-between gap-4 rounded-sm border p-5 transition-colors ${
                        quantities[extra.id] ? 'border-gold bg-gold/8' : 'border-line bg-surface'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-display text-lg">{extra.name}</p>
                        {extra.description && (
                          <p className="text-xs leading-relaxed text-subtle">{extra.description}</p>
                        )}
                      </div>
                      <Quantity
                        name={extra.name}
                        value={quantities[extra.id] ?? 0}
                        onChange={(quantity) => setQuantity(extra.id, quantity)}
                      />
                    </li>
                  ))}
                </ul>

                <div className="mt-8 flex items-center justify-between gap-4">
                  {backButton}
                  <button type="button" onClick={() => goTo('Date & Time')} className="btn btn-gold">
                    {chosenExtras.length ? 'Next: Date & Time' : 'No extras, thanks'}
                  </button>
                </div>
              </Step>
            )}

            {step === 'Date & Time' && (
              <Step
                key={step}
                title="Pick a Date & Time"
                intro={
                  <span className="text-gold">
                    {bookingTitle({ service, package: selectedPackage })}
                  </span>
                }
                takeFocus={Boolean(visitedStep)}
              >
                <SlotPicker
                  serviceId={serviceId}
                  coverageHours={selectedPackage?.coverageHours}
                  date={when.date}
                  slot={when.slot}
                  onChange={setWhen}
                />
                <div className="mt-8 flex items-center justify-between gap-4">
                  {backButton}
                  <button
                    type="button"
                    onClick={() => goTo('Your Details')}
                    disabled={!when.slot}
                    className="btn btn-gold"
                  >
                    Next: Your Details
                  </button>
                </div>
              </Step>
            )}

            {step === 'Your Details' && (
              <Step
                key={step}
                title="Your Details"
                intro="So we know who is coming and how to reach you."
                takeFocus={Boolean(visitedStep)}
              >
                <form onSubmit={handleSubmit(() => goTo('Cart'))} noValidate>
                  <div className="grid gap-5 sm:grid-cols-2">
                    {DETAIL_FIELDS.map(({ name, label, autoComplete, wide, type = 'text' }) => (
                      <div key={name} className={wide ? 'sm:col-span-2' : undefined}>
                        <label className="input-label" htmlFor={name}>
                          {label}
                        </label>
                        <input
                          id={name}
                          type={type}
                          autoComplete={autoComplete}
                          {...register(name)}
                          className="input-field"
                          aria-invalid={Boolean(errors[name])}
                        />
                        {errors[name] && <p className="input-error">{errors[name].message}</p>}
                      </div>
                    ))}

                    <div className="sm:col-span-2">
                      <label className="input-label" htmlFor="notes">
                        Special Requests / Notes <span className="text-subtle">(optional)</span>
                      </label>
                      <textarea
                        id="notes"
                        rows={3}
                        {...register('notes')}
                        className="input-field resize-y"
                        placeholder="Outfit notes, props, anything we should know…"
                      />
                      {errors.notes && <p className="input-error">{errors.notes.message}</p>}
                    </div>
                  </div>

                  <div className="mt-8 flex items-center justify-between gap-4">
                    {backButton}
                    <button type="submit" className="btn btn-gold">
                      View Cart
                    </button>
                  </div>
                </form>
              </Step>
            )}

            {step === 'Cart' && (
              <Step
                key={step}
                title="Your Cart"
                intro="Check your picks. You can still change or remove anything."
                takeFocus={Boolean(visitedStep)}
              >
                <Cart
                  service={service}
                  selectedPackage={selectedPackage}
                  sessionPrice={
                    selectedPackage?.price ?? when.slot.priceOverride ?? service.basePrice
                  }
                  extras={chosenExtras}
                  canAddExtras={extras.length > 0}
                  onQuantity={setQuantity}
                  date={when.date}
                  slot={when.slot}
                  client={getValues()}
                  onChange={goTo}
                />
                <div className="mt-8 flex items-center justify-between gap-4">
                  {backButton}
                  <button
                    type="button"
                    onClick={handleSubmit(submitBooking)}
                    disabled={mutation.isPending}
                    className="btn btn-gold min-w-45"
                  >
                    {mutation.isPending ? <Spinner /> : 'Book This Session'}
                  </button>
                </div>
              </Step>
            )}

            <p className="mt-14 border-t border-line pt-6 text-[13px] text-subtle">
              Questions before you book? See our{' '}
              <Link to="/faq" className="text-gold underline-offset-4 hover:underline">
                FAQ
              </Link>{' '}
              or{' '}
              <Link to="/contact" className="text-gold underline-offset-4 hover:underline">
                contact us
              </Link>
              .
            </p>
          </>
        )}
      </div>
    </div>
  )
}
