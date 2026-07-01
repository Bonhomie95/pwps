// src/pages/BookingPage.jsx
import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { format, addDays, isBefore, startOfDay } from 'date-fns'
import toast from 'react-hot-toast'
import { Calendar, Clock, User, CheckCircle, ChevronLeft, ChevronRight, Loader } from 'lucide-react'
import { bookingAPI, serviceAPI } from '../lib/api'
import { useAuthStore } from '../store/authStore'

const schema = z.object({
  firstName: z.string().min(1, 'Required'),
  lastName: z.string().min(1, 'Required'),
  email: z.string().email('Invalid email'),
  phone: z.string().min(7, 'Required'),
  notes: z.string().optional(),
})

const STEPS = ['Service', 'Date & Time', 'Your Details', 'Confirm']

export default function BookingPage() {
  const [step, setStep] = useState(0)
  const [selectedService, setSelectedService] = useState(null)
  const [selectedDate, setSelectedDate] = useState(null)
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [calendarMonth, setCalendarMonth] = useState(new Date())
  const { user } = useAuthStore()
  const navigate = useNavigate()

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      firstName: user?.firstName || '',
      lastName: user?.lastName || '',
      email: user?.email || '',
      phone: user?.phone || '',
    }
  })

  const { data: servicesData } = useQuery({
    queryKey: ['services'],
    queryFn: () => serviceAPI.getAll().then(r => r.data),
  })

  const { data: slotsData, isLoading: slotsLoading } = useQuery({
    queryKey: ['slots', selectedDate],
    queryFn: () => bookingAPI.getSlots(format(selectedDate, 'yyyy-MM-dd')).then(r => r.data),
    enabled: !!selectedDate,
  })

  const mutation = useMutation({
    mutationFn: (data) => bookingAPI.create(data).then(r => r.data),
    onSuccess: (data) => {
      navigate(`/booking/confirmed/${data.booking.bookingRef}`)
    },
    onError: (err) => {
      toast.error(err.response?.data?.error || 'Booking failed. Please try again.')
    },
  })

  const services = servicesData?.services || []
  const slots = slotsData?.slots || []

  // Calendar helpers
  const today = startOfDay(new Date())
  const daysInMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0).getDate()
  const firstDay = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1).getDay()

  const onSubmit = (formData) => {
    mutation.mutate({
      serviceId: selectedService.id,
      scheduledDate: format(selectedDate, 'yyyy-MM-dd'),
      startTime: selectedSlot.startTime,
      ...formData,
    })
  }

  const totalPrice = selectedSlot?.priceOverride || selectedService?.basePrice

  return (
    <div style={{ paddingTop: 100, minHeight: '100vh' }}>
      <div className="container" style={{ maxWidth: 860, paddingBottom: 80 }}>

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 48, paddingTop: 40 }}>
          <span className="badge badge-gold" style={{ marginBottom: 16 }}>Reserve Your Session</span>
          <h1 className="display" style={{ fontSize: 'clamp(36px, 5vw, 60px)' }}>
            Book a <em style={{ color: 'var(--gold)' }}>Shoot</em>
          </h1>
        </motion.div>

        {/* Stepper */}
        <div style={{ display: 'flex', gap: 0, marginBottom: 48 }}>
          {STEPS.map((s, i) => (
            <div key={s} style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
                <div style={{
                  width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: i < step ? 'var(--gold)' : i === step ? 'var(--gold)' : 'var(--black-4)',
                  border: i <= step ? 'none' : '1px solid var(--grey)',
                  fontSize: 13, fontWeight: 500, color: i <= step ? 'black' : 'var(--grey-light)',
                  transition: 'all 0.3s',
                }}>
                  {i < step ? <CheckCircle size={16} /> : i + 1}
                </div>
                <p style={{ fontSize: 11, color: i <= step ? 'var(--white)' : 'var(--grey-mid)', marginTop: 6, textAlign: 'center' }}>{s}</p>
              </div>
              {i < STEPS.length - 1 && (
                <div style={{ flex: 1, height: 1, background: i < step ? 'var(--gold)' : 'var(--black-5)', maxWidth: 60, transition: 'background 0.3s' }} />
              )}
            </div>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {/* STEP 0: SERVICE */}
          {step === 0 && (
            <motion.div key="step0" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 28, marginBottom: 8 }}>Choose a Service</h2>
              <p style={{ fontSize: 14, color: 'var(--grey-light)', marginBottom: 28 }}>Select the type of shoot you'd like to book.</p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 12 }}>
                {services.map(s => (
                  <button key={s.id} onClick={() => setSelectedService(s)} style={{
                    padding: '20px', textAlign: 'left', borderRadius: 4,
                    background: selectedService?.id === s.id ? 'var(--gold-muted)' : 'var(--black-2)',
                    border: `1px solid ${selectedService?.id === s.id ? 'var(--gold)' : 'var(--black-5)'}`,
                    cursor: 'pointer', transition: 'all 0.2s',
                  }}>
                    <p style={{ fontFamily: 'var(--font-display)', fontSize: 18, marginBottom: 4 }}>{s.name}</p>
                    <p style={{ fontSize: 12, color: 'var(--grey-light)', marginBottom: 10, lineHeight: 1.5 }}>{s.description}</p>
                    <p style={{ fontSize: 14, color: 'var(--gold)', fontWeight: 500 }}>From ₦{Number(s.basePrice).toLocaleString()}</p>
                  </button>
                ))}
              </div>
              <div style={{ marginTop: 32, display: 'flex', justifyContent: 'flex-end' }}>
                <button onClick={() => setStep(1)} disabled={!selectedService} className="btn btn-gold" style={{ opacity: selectedService ? 1 : 0.4 }}>
                  Next: Date & Time
                </button>
              </div>
            </motion.div>
          )}

          {/* STEP 1: DATE & TIME */}
          {step === 1 && (
            <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 28, marginBottom: 8 }}>Pick a Date & Time</h2>
              <p style={{ fontSize: 14, color: 'var(--grey-light)', marginBottom: 28 }}>Select an available date and 1-hour slot.</p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32 }}>
                {/* Calendar */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <button onClick={() => setCalendarMonth(m => new Date(m.getFullYear(), m.getMonth() - 1))} style={{ color: 'var(--grey-light)' }}>
                      <ChevronLeft size={20} />
                    </button>
                    <p style={{ fontFamily: 'var(--font-display)', fontSize: 18 }}>
                      {format(calendarMonth, 'MMMM yyyy')}
                    </p>
                    <button onClick={() => setCalendarMonth(m => new Date(m.getFullYear(), m.getMonth() + 1))} style={{ color: 'var(--grey-light)' }}>
                      <ChevronRight size={20} />
                    </button>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
                    {['S','M','T','W','T','F','S'].map((d, i) => (
                      <div key={i} style={{ textAlign: 'center', fontSize: 11, color: 'var(--grey-mid)', padding: '4px 0' }}>{d}</div>
                    ))}
                    {Array(firstDay).fill(null).map((_, i) => <div key={`empty-${i}`} />)}
                    {Array(daysInMonth).fill(null).map((_, i) => {
                      const date = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), i + 1)
                      const isPast = isBefore(date, addDays(today, 1))
                      const isSelected = selectedDate && format(date, 'yyyy-MM-dd') === format(selectedDate, 'yyyy-MM-dd')
                      return (
                        <button key={i}
                          disabled={isPast}
                          onClick={() => { setSelectedDate(date); setSelectedSlot(null) }}
                          style={{
                            aspectRatio: '1', borderRadius: 4, fontSize: 13, fontWeight: 400,
                            background: isSelected ? 'var(--gold)' : 'transparent',
                            color: isPast ? 'var(--black-5)' : isSelected ? 'black' : 'var(--white)',
                            cursor: isPast ? 'default' : 'pointer',
                            border: 'none', transition: 'all 0.15s',
                          }}>
                          {i + 1}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Time slots */}
                <div>
                  <p style={{ fontSize: 13, color: 'var(--grey-light)', marginBottom: 16 }}>
                    {selectedDate ? `Available slots — ${format(selectedDate, 'EEE, MMM d')}` : 'Select a date first'}
                  </p>
                  {slotsLoading && <div className="spinner" />}
                  {!slotsLoading && slots.length === 0 && selectedDate && (
                    <p style={{ fontSize: 13, color: 'var(--grey-light)' }}>No available slots on this date.</p>
                  )}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    {slots.map(slot => (
                      <button key={slot.startTime}
                        disabled={!slot.available}
                        onClick={() => setSelectedSlot(slot)}
                        style={{
                          padding: '12px', borderRadius: 4, fontSize: 13, textAlign: 'center',
                          background: selectedSlot?.startTime === slot.startTime ? 'var(--gold-muted)' : 'var(--black-2)',
                          border: `1px solid ${selectedSlot?.startTime === slot.startTime ? 'var(--gold)' : slot.available ? 'var(--black-5)' : 'var(--black-4)'}`,
                          color: !slot.available ? 'var(--grey)' : 'var(--white)',
                          cursor: slot.available ? 'pointer' : 'default',
                          transition: 'all 0.15s',
                          textDecoration: !slot.available ? 'line-through' : 'none',
                        }}>
                        <p>{slot.label}</p>
                        {slot.priceOverride && (
                          <p style={{ fontSize: 11, color: 'var(--gold)', marginTop: 2 }}>₦{Number(slot.priceOverride).toLocaleString()}</p>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div style={{ marginTop: 32, display: 'flex', justifyContent: 'space-between' }}>
                <button onClick={() => setStep(0)} className="btn btn-ghost" style={{ padding: '12px 24px' }}>Back</button>
                <button onClick={() => setStep(2)} disabled={!selectedDate || !selectedSlot} className="btn btn-gold" style={{ opacity: selectedDate && selectedSlot ? 1 : 0.4 }}>
                  Next: Your Details
                </button>
              </div>
            </motion.div>
          )}

          {/* STEP 2: DETAILS */}
          {step === 2 && (
            <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 28, marginBottom: 8 }}>Your Details</h2>
              <p style={{ fontSize: 14, color: 'var(--grey-light)', marginBottom: 28 }}>We'll use this to confirm your booking.</p>
              <form style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                {[
                  { field: 'firstName', label: 'First Name', col: '1' },
                  { field: 'lastName', label: 'Last Name', col: '1' },
                  { field: 'email', label: 'Email Address', col: 'full' },
                  { field: 'phone', label: 'Phone Number', col: 'full' },
                ].map(({ field, label, col }) => (
                  <div key={field} style={{ gridColumn: col === 'full' ? 'span 2' : 'span 1' }}>
                    <label className="input-label">{label}</label>
                    <input {...register(field)} className="input-field" placeholder={label} />
                    {errors[field] && <p className="input-error">{errors[field].message}</p>}
                  </div>
                ))}
                <div style={{ gridColumn: 'span 2' }}>
                  <label className="input-label">Special Requests / Notes <span style={{ color: 'var(--grey-mid)' }}>(optional)</span></label>
                  <textarea {...register('notes')} className="input-field" rows={3} placeholder="Any special requirements, outfit notes, prop requests..." style={{ resize: 'vertical' }} />
                </div>
              </form>
              <div style={{ marginTop: 32, display: 'flex', justifyContent: 'space-between' }}>
                <button onClick={() => setStep(1)} className="btn btn-ghost" style={{ padding: '12px 24px' }}>Back</button>
                <button onClick={handleSubmit(() => setStep(3))} className="btn btn-gold">Review Booking</button>
              </div>
            </motion.div>
          )}

          {/* STEP 3: CONFIRM */}
          {step === 3 && (
            <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 28, marginBottom: 8 }}>Confirm Your Booking</h2>
              <p style={{ fontSize: 14, color: 'var(--grey-light)', marginBottom: 28 }}>Review and confirm. Payment is made at the studio.</p>

              <div style={{ background: 'var(--black-2)', border: '1px solid var(--black-5)', borderRadius: 8, overflow: 'hidden', marginBottom: 24 }}>
                <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--black-5)', background: 'var(--gold-subtle)' }}>
                  <p style={{ fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--gold)', marginBottom: 4 }}>Booking Summary</p>
                </div>
                <div style={{ padding: '20px 24px' }}>
                  {[
                    ['Service', selectedService?.name],
                    ['Date', selectedDate && format(selectedDate, 'EEEE, MMMM d, yyyy')],
                    ['Time', selectedSlot?.label],
                    ['Duration', '1 Hour'],
                    ['Amount Due', `₦${Number(totalPrice).toLocaleString()} (Pay at studio)`],
                  ].map(([label, value]) => (
                    <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--black-5)' }}>
                      <span style={{ fontSize: 13, color: 'var(--grey-light)' }}>{label}</span>
                      <span style={{ fontSize: 13, fontWeight: 500, color: label === 'Amount Due' ? 'var(--gold)' : 'var(--white)' }}>{value}</span>
                    </div>
                  ))}
                </div>
              </div>

              <p style={{ fontSize: 12, color: 'var(--grey-mid)', marginBottom: 24 }}>
                By confirming, you agree that payment is made in full at the studio. To reschedule, contact us directly.
              </p>

              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <button onClick={() => setStep(2)} className="btn btn-ghost" style={{ padding: '12px 24px' }}>Back</button>
                <button
                  onClick={handleSubmit(onSubmit)}
                  className="btn btn-gold"
                  disabled={mutation.isPending}
                  style={{ minWidth: 180, justifyContent: 'center' }}>
                  {mutation.isPending ? <Loader size={16} style={{ animation: 'spin 1s linear infinite' }} /> : 'Confirm Booking'}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
