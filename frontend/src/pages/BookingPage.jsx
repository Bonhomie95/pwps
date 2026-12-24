// src/pages/BookingPage.jsx
import { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { addDays, format, isBefore, startOfDay } from 'date-fns'
import toast from 'react-hot-toast'
import { CheckCircle, ChevronLeft, ChevronRight } from 'lucide-react'
import { apiErrorMessage, bookingAPI, serviceAPI } from '../lib/api'
import { bookingTitle, naira } from '../lib/format'
import { useAuthStore } from '../store/authStore'
import PackageGrid from '../components/services/PackageGrid'
import PageMeta from '../components/ui/PageMeta'
import Spinner from '../components/ui/Spinner'

const schema = z.object({
  firstName: z.string().trim().min(1, 'First name is required'),
  lastName: z.string().trim().min(1, 'Last name is required'),
  email: z.string().trim().email('Enter a valid email address'),
  phone: z.string().trim().min(7, 'Enter a valid phone number'),
  notes: z.string().max(2000).optional(),
})

// Each step is keyed, so changing step remounts the panel and replays this
// entrance. Deliberately no `exit` + AnimatePresence: coordinating an exit
// before the next panel mounts left the incoming step stuck at opacity 0.
const STEP_MOTION = {
  initial: { opacity: 0, x: 20 },
  animate: { opacity: 1, x: 0 },
}
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function BookingPage() {
  const [step, setStep] = useState('Service')
  const [selectedService, setSelectedService] = useState(null)
  const [selectedDate, setSelectedDate] = useState(null)
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [calendarMonth, setCalendarMonth] = useState(() => startOfDay(new Date()))

  const user = useAuthStore((s) => s.user)
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [packageId, setPackageId] = useState(() => searchParams.get('package'))

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      firstName: user?.firstName ?? '',
      lastName: user?.lastName ?? '',
      email: user?.email ?? '',
      phone: user?.phone ?? '',
      notes: '',
    },
  })

  const { data: servicesData, isPending: servicesPending } = useQuery({
    queryKey: ['services'],
    queryFn: serviceAPI.getAll,
  })
  const services = useMemo(() => servicesData?.services ?? [], [servicesData])

  // Looked up in the chosen service, so switching service drops the other one's package.
  const packages = selectedService?.packages ?? []
  const selectedPackage = packages.find((pkg) => pkg.id === packageId)

  // Before a service is picked, count the Package step if any service would need it:
  // the stepper then rarely changes length.
  const hasPackageStep = selectedService
    ? packages.length > 0
    : services.some((service) => service.packages?.length > 0)
  const steps = [
    'Service',
    ...(hasPackageStep ? ['Package'] : []),
    'Date & Time',
    'Your Details',
    'Confirm',
  ]
  const stepIndex = steps.indexOf(step)

  const goTo = (name) => {
    setStep(name)
    // Four packages stack tall on a phone; the shorter next step would open at its end.
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  const goNext = () => goTo(steps[stepIndex + 1])
  const goBack = () => goTo(steps[stepIndex - 1])

  // Links from the services pages carry ?service=<id>, plus &package=<id> once one is
  // chosen; start at the first step they leave open.
  const preselectedId = searchParams.get('service')
  const [resolvingPreselect, setResolvingPreselect] = useState(Boolean(preselectedId))

  useEffect(() => {
    if (!resolvingPreselect || servicesPending) return
    const match = services.find((service) => service.id === preselectedId)
    if (match) {
      setSelectedService(match)
      const needsPackage =
        match.packages?.length > 0 && !match.packages.some((pkg) => pkg.id === packageId)
      setStep(needsPackage ? 'Package' : 'Date & Time')
    }
    setResolvingPreselect(false)
  }, [resolvingPreselect, servicesPending, preselectedId, packageId, services])

  const dateKey = selectedDate ? format(selectedDate, 'yyyy-MM-dd') : null

  const { data: slotsData, isFetching: slotsLoading } = useQuery({
    queryKey: ['slots', dateKey],
    queryFn: () => bookingAPI.getSlots(dateKey),
    enabled: Boolean(dateKey),
  })

  const slots = slotsData?.slots ?? []
  const unavailableReason = slotsData?.reason

  const mutation = useMutation({
    mutationFn: bookingAPI.create,
    onSuccess: (data) => navigate(`/booking/confirmed/${data.booking.bookingRef}`),
    onError: (error) => {
      toast.error(apiErrorMessage(error, 'Booking failed. Please try again.'))
      // A 409 means someone else took the slot while this form was open.
      if (error?.response?.status === 409) {
        setSelectedSlot(null)
        goTo('Date & Time')
      }
    },
  })

  const today = startOfDay(new Date())
  const monthStart = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1)
  const daysInMonth = new Date(
    calendarMonth.getFullYear(),
    calendarMonth.getMonth() + 1,
    0,
  ).getDate()
  const leadingBlanks = monthStart.getDay()
  const canGoBackAMonth = monthStart > new Date(today.getFullYear(), today.getMonth(), 1)

  // A slot is one hour long; with hours of coverage, only its start time is true.
  const coverageHours = selectedPackage?.coverageHours
  const slotTime = (slot) => (coverageHours ? slot.startTime : slot.label)

  const totalPrice =
    selectedPackage?.price ?? selectedSlot?.priceOverride ?? selectedService?.basePrice

  const submitBooking = (values) =>
    mutation.mutate({
      serviceId: selectedService.id,
      packageId: selectedPackage?.id,
      scheduledDate: dateKey,
      startTime: selectedSlot.startTime,
      ...values,
    })

  return (
    <div className="min-h-screen pt-25">
      <PageMeta
        title="Book a Shoot"
        description="Reserve a session at Prince White Photography Studio in Lagos. Choose your service and package, pick a date and time, and confirm online."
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

        {resolvingPreselect ? (
          <div className="flex justify-center py-20">
            <Spinner />
          </div>
        ) : (
          <>
            {/* ── SERVICE ── */}
            {step === 'Service' && (
              <motion.section key={step} {...STEP_MOTION}>
                <h2 className="mb-2 font-display text-[28px]">Choose a Service</h2>
                <p className="mb-7 text-sm text-subtle">
                  Select the type of shoot you&apos;d like to book.
                </p>

                <div className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-3">
                  {services.map((service) => {
                    const isSelected = selectedService?.id === service.id
                    return (
                      <button
                        key={service.id}
                        type="button"
                        onClick={() => setSelectedService(service)}
                        aria-pressed={isSelected}
                        className={`rounded-sm border p-5 text-left transition-colors ${
                          isSelected
                            ? 'border-gold bg-gold/15'
                            : 'border-line bg-surface hover:border-line-strong'
                        }`}
                      >
                        <p className="mb-1 font-display text-lg">{service.name}</p>
                        <p className="mb-2.5 text-xs leading-relaxed text-subtle">
                          {service.description}
                        </p>
                        <p className="text-sm font-medium text-gold">
                          From {naira(service.basePrice)}
                        </p>
                      </button>
                    )
                  })}
                </div>

                <div className="mt-8 flex justify-end">
                  <button
                    type="button"
                    onClick={goNext}
                    disabled={!selectedService}
                    className="btn btn-gold"
                  >
                    Next: {steps[1]}
                  </button>
                </div>
              </motion.section>
            )}

            {/* ── PACKAGE ── */}
            {step === 'Package' && (
              <motion.section key={step} {...STEP_MOTION}>
                <h2 className="mb-2 font-display text-[28px]">Choose a Package</h2>
                <p className="mb-7 text-sm text-subtle">
                  Compare the {selectedService.name} packages and pick the one that suits you.
                </p>

                <PackageGrid
                  packages={packages}
                  selectedId={selectedPackage?.id}
                  action={(pkg) => (
                    <button
                      type="button"
                      onClick={() => {
                        setPackageId(pkg.id)
                        goNext()
                      }}
                      className={`btn w-full !px-4 ${
                        pkg.id === selectedPackage?.id ? 'btn-gold' : 'btn-outline'
                      }`}
                    >
                      {pkg.id === selectedPackage?.id ? 'Continue with' : 'Choose'} {pkg.name}
                    </button>
                  )}
                />

                <div className="mt-8">
                  <button type="button" onClick={goBack} className="btn btn-ghost btn-sm">
                    Back
                  </button>
                </div>
              </motion.section>
            )}

            {/* ── DATE & TIME ── */}
            {step === 'Date & Time' && (
              <motion.section key={step} {...STEP_MOTION}>
                <h2 className="mb-2 font-display text-[28px]">Pick a Date &amp; Time</h2>
                <p className="mb-2 text-sm text-gold">
                  {bookingTitle({ service: selectedService, package: selectedPackage })}
                </p>
                <p className="mb-7 text-sm text-subtle">
                  Select an available date and start time. Bookings open from tomorrow.
                </p>

                <div className="grid gap-8 md:grid-cols-2">
                  {/* Calendar */}
                  <div>
                    <div className="mb-4 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() =>
                          setCalendarMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))
                        }
                        disabled={!canGoBackAMonth}
                        aria-label="Previous month"
                        className="text-subtle hover:text-cream disabled:opacity-30"
                      >
                        <ChevronLeft size={20} />
                      </button>
                      <p className="font-display text-lg">{format(calendarMonth, 'MMMM yyyy')}</p>
                      <button
                        type="button"
                        onClick={() =>
                          setCalendarMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))
                        }
                        aria-label="Next month"
                        className="text-subtle hover:text-cream"
                      >
                        <ChevronRight size={20} />
                      </button>
                    </div>

                    <div className="grid grid-cols-7 gap-1">
                      {WEEKDAYS.map((day) => (
                        <div key={day} className="py-1 text-center text-[11px] text-muted">
                          {day.charAt(0)}
                        </div>
                      ))}

                      {Array.from({ length: leadingBlanks }, (_, i) => (
                        <div key={`blank-${i}`} />
                      ))}

                      {Array.from({ length: daysInMonth }, (_, i) => {
                        const date = new Date(
                          calendarMonth.getFullYear(),
                          calendarMonth.getMonth(),
                          i + 1,
                        )
                        const isPast = isBefore(date, addDays(today, 1))
                        const isSelected = dateKey === format(date, 'yyyy-MM-dd')

                        return (
                          <button
                            key={date.toISOString()}
                            type="button"
                            disabled={isPast}
                            aria-label={format(date, 'EEEE, d MMMM yyyy')}
                            aria-pressed={isSelected}
                            onClick={() => {
                              setSelectedDate(date)
                              setSelectedSlot(null)
                            }}
                            className={`aspect-square rounded-sm text-[13px] transition-colors ${
                              isSelected
                                ? 'bg-gold font-medium text-ink'
                                : isPast
                                  ? 'cursor-default text-line'
                                  : 'text-cream hover:bg-surface-3'
                            }`}
                          >
                            {i + 1}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Slots */}
                  <div>
                    <p className="mb-4 text-[13px] text-subtle">
                      {selectedDate
                        ? `Available slots — ${format(selectedDate, 'EEE, MMM d')}`
                        : 'Select a date first'}
                    </p>

                    {slotsLoading && <Spinner />}

                    {!slotsLoading && selectedDate && slots.length === 0 && (
                      <p className="text-[13px] text-subtle">
                        {unavailableReason
                          ? `Unavailable — ${unavailableReason.toLowerCase()}.`
                          : 'No available slots on this date.'}
                      </p>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      {!slotsLoading &&
                        slots.map((slot) => {
                          const isSelected = selectedSlot?.startTime === slot.startTime
                          return (
                            <button
                              key={slot.startTime}
                              type="button"
                              disabled={!slot.available}
                              aria-pressed={isSelected}
                              onClick={() => setSelectedSlot(slot)}
                              className={`rounded-sm border p-3 text-center text-[13px] transition-colors ${
                                isSelected
                                  ? 'border-gold bg-gold/15 text-cream'
                                  : slot.available
                                    ? 'border-line bg-surface text-cream hover:border-line-strong'
                                    : 'cursor-default border-surface-3 bg-surface-2 text-line-strong line-through'
                              }`}
                            >
                              <span className="block">{slotTime(slot)}</span>
                              {slot.priceOverride && !selectedPackage && (
                                <span className="mt-0.5 block text-[11px] text-gold">
                                  {naira(slot.priceOverride)}
                                </span>
                              )}
                            </button>
                          )
                        })}
                    </div>
                  </div>
                </div>

                <div className="mt-8 flex justify-between">
                  <button type="button" onClick={goBack} className="btn btn-ghost btn-sm">
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    disabled={!selectedDate || !selectedSlot}
                    className="btn btn-gold"
                  >
                    Next: Your Details
                  </button>
                </div>
              </motion.section>
            )}

            {/* ── YOUR DETAILS ── */}
            {step === 'Your Details' && (
              <motion.section key={step} {...STEP_MOTION}>
                <h2 className="mb-2 font-display text-[28px]">Your Details</h2>
                <p className="mb-7 text-sm text-subtle">
                  We&apos;ll use this to confirm your booking.
                </p>

                <form className="grid gap-5 sm:grid-cols-2" noValidate>
                  {[
                    {
                      name: 'firstName',
                      label: 'First Name',
                      autoComplete: 'given-name',
                      full: false,
                    },
                    {
                      name: 'lastName',
                      label: 'Last Name',
                      autoComplete: 'family-name',
                      full: false,
                    },
                    {
                      name: 'email',
                      label: 'Email Address',
                      autoComplete: 'email',
                      full: true,
                      type: 'email',
                    },
                    {
                      name: 'phone',
                      label: 'Phone Number',
                      autoComplete: 'tel',
                      full: true,
                      type: 'tel',
                    },
                  ].map(({ name, label, autoComplete, full, type }) => (
                    <div key={name} className={full ? 'sm:col-span-2' : undefined}>
                      <label className="input-label" htmlFor={name}>
                        {label}
                      </label>
                      <input
                        id={name}
                        type={type ?? 'text'}
                        autoComplete={autoComplete}
                        {...register(name)}
                        className="input-field"
                        placeholder={label}
                        aria-invalid={Boolean(errors[name])}
                      />
                      {errors[name] && <p className="input-error">{errors[name].message}</p>}
                    </div>
                  ))}

                  <div className="sm:col-span-2">
                    <label className="input-label" htmlFor="notes">
                      Special Requests / Notes <span className="text-muted">(optional)</span>
                    </label>
                    <textarea
                      id="notes"
                      rows={3}
                      {...register('notes')}
                      className="input-field resize-y"
                      placeholder="Any special requirements, outfit notes, prop requests…"
                    />
                    {errors.notes && <p className="input-error">{errors.notes.message}</p>}
                  </div>
                </form>

                <div className="mt-8 flex justify-between">
                  <button type="button" onClick={goBack} className="btn btn-ghost btn-sm">
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmit(goNext)}
                    className="btn btn-gold"
                  >
                    Review Booking
                  </button>
                </div>
              </motion.section>
            )}

            {/* ── CONFIRM ── */}
            {step === 'Confirm' && (
              <motion.section key={step} {...STEP_MOTION}>
                <h2 className="mb-2 font-display text-[28px]">Confirm Your Booking</h2>
                <p className="mb-7 text-sm text-subtle">
                  Review and confirm. Payment is made at the studio.
                </p>

                <div className="panel mb-6 overflow-hidden">
                  <div className="border-b border-line bg-gold/6 px-6 py-5">
                    <p className="text-[11px] uppercase tracking-[0.1em] text-gold">
                      Booking Summary
                    </p>
                  </div>
                  <dl className="px-6 py-5">
                    {[
                      ['Service', selectedService?.name],
                      ...(selectedPackage ? [['Package', selectedPackage.name]] : []),
                      ['Date', selectedDate && format(selectedDate, 'EEEE, MMMM d, yyyy')],
                      ['Time', slotTime(selectedSlot)],
                      coverageHours ? ['Coverage', `${coverageHours} Hours`] : ['Duration', '1 Hour'],
                      ['Amount Due', `${naira(totalPrice)} (Pay at studio)`],
                    ].map(([label, value]) => (
                      <div
                        key={label}
                        className="flex justify-between gap-4 border-b border-line py-2.5 last:border-0"
                      >
                        <dt className="text-[13px] text-subtle">{label}</dt>
                        <dd
                          className={`text-right text-[13px] font-medium ${
                            label === 'Amount Due' ? 'text-gold' : 'text-cream'
                          }`}
                        >
                          {value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>

                <p className="mb-6 text-xs text-muted">
                  By confirming, you agree that payment is made in full at the studio. To
                  reschedule, contact us directly.
                </p>

                <div className="flex justify-between">
                  <button type="button" onClick={goBack} className="btn btn-ghost btn-sm">
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmit(submitBooking)}
                    disabled={mutation.isPending}
                    className="btn btn-gold min-w-45"
                  >
                    {mutation.isPending ? <Spinner /> : 'Confirm Booking'}
                  </button>
                </div>
              </motion.section>
            )}
          </>
        )}
      </div>
    </div>
  )
}
