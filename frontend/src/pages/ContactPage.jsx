// src/pages/ContactPage.jsx
import { useMutation, useQuery } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { Mail, MapPin, MessageCircle, Phone, Send } from 'lucide-react'
import { adminAPI, apiErrorMessage, inquiryAPI } from '../lib/api'
import PageMeta from '../components/ui/PageMeta'
import Spinner from '../components/ui/Spinner'

const SERVICE_OPTIONS = [
  'Wedding', 'Pre-Wedding', 'Birthday', 'Model Shoot', 'Corporate',
  'Maternity', 'Graduation', 'Music Video', 'Private Jet Set', 'Fashion Editorial',
]

export default function ContactPage() {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm()

  const { data: settingsData } = useQuery({
    queryKey: ['public-settings'],
    queryFn: adminAPI.getPublicSettings,
    staleTime: 60 * 60 * 1000,
  })
  const settings = settingsData?.settings ?? {}

  const phone = settings.studio_phone || '+234 000 000 0000'
  const email = settings.studio_email || 'hello@princewhitestudio.com'
  const address = settings.studio_address || 'Lagos, Nigeria'
  const whatsapp = (settings.studio_whatsapp || phone).replace(/\D/g, '')

  const mutation = useMutation({
    mutationFn: inquiryAPI.submit,
    onSuccess: () => {
      toast.success("Message sent! We'll be in touch soon.")
      reset()
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Failed to send. Please try again.')),
  })

  const details = [
    { icon: Phone, label: 'Phone', value: phone, href: `tel:${phone.replace(/\s/g, '')}` },
    { icon: Mail, label: 'Email', value: email, href: `mailto:${email}` },
    { icon: MapPin, label: 'Location', value: address, href: null },
  ]

  return (
    <div className="pt-25">
      <PageMeta
        title="Contact"
        description="Get in touch with Prince White Photography Studio in Lagos. Call, email, or send us a message about your shoot."
      />

      <section className="section-sm">
        <div className="container-page">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <span className="badge badge-gold mb-4">Get in Touch</span>
            <h1 className="display text-[clamp(2.5rem,6vw,4.5rem)]">
              Contact <em className="not-italic text-gold italic">Us</em>
            </h1>
          </motion.div>
        </div>
      </section>

      <section className="section-sm">
        <div className="container-page">
          <div className="grid gap-16 lg:grid-cols-[1fr_1.5fr]">
            {/* Studio details */}
            <div>
              <h2 className="mb-5 font-display text-[28px]">Studio Information</h2>

              <ul className="space-y-6">
                {details.map(({ icon: Icon, label, value, href }) => (
                  <li key={label} className="flex gap-4">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-full border border-gold bg-gold/6">
                      <Icon size={18} className="text-gold" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="mb-1 text-[11px] uppercase tracking-[0.08em] text-muted">{label}</p>
                      {href ? (
                        <a href={href} className="break-all text-[15px] transition-colors hover:text-gold">
                          {value}
                        </a>
                      ) : (
                        <p className="text-[15px]">{value}</p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>

              <a
                href={`https://wa.me/${whatsapp}`}
                target="_blank"
                rel="noreferrer noopener"
                className="mt-8 inline-flex items-center gap-2.5 rounded-sm border border-whatsapp/30 bg-whatsapp/10 px-6 py-3.5 text-sm text-whatsapp transition-colors hover:bg-whatsapp/20"
              >
                <MessageCircle size={18} /> Chat on WhatsApp
              </a>
            </div>

            {/* Inquiry form */}
            <form onSubmit={handleSubmit((values) => mutation.mutate(values))} noValidate>
              <div className="mb-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="input-label" htmlFor="firstName">
                    First Name *
                  </label>
                  <input
                    id="firstName"
                    {...register('firstName', { required: 'First name is required' })}
                    className="input-field"
                    placeholder="First name"
                    autoComplete="given-name"
                    aria-invalid={Boolean(errors.firstName)}
                  />
                  {errors.firstName && <p className="input-error">{errors.firstName.message}</p>}
                </div>
                <div>
                  <label className="input-label" htmlFor="lastName">
                    Last Name *
                  </label>
                  <input
                    id="lastName"
                    {...register('lastName', { required: 'Last name is required' })}
                    className="input-field"
                    placeholder="Last name"
                    autoComplete="family-name"
                    aria-invalid={Boolean(errors.lastName)}
                  />
                  {errors.lastName && <p className="input-error">{errors.lastName.message}</p>}
                </div>
              </div>

              <div className="mb-4">
                <label className="input-label" htmlFor="email">
                  Email *
                </label>
                <input
                  id="email"
                  type="email"
                  {...register('email', {
                    required: 'Email is required',
                    pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email address' },
                  })}
                  className="input-field"
                  placeholder="your@email.com"
                  autoComplete="email"
                  aria-invalid={Boolean(errors.email)}
                />
                {errors.email && <p className="input-error">{errors.email.message}</p>}
              </div>

              <div className="mb-4">
                <label className="input-label" htmlFor="phone">
                  Phone
                </label>
                <input
                  id="phone"
                  {...register('phone')}
                  className="input-field"
                  placeholder="+234 000 000 0000"
                  autoComplete="tel"
                />
              </div>

              <div className="mb-4">
                <label className="input-label" htmlFor="service">
                  Service of Interest
                </label>
                <select id="service" {...register('service')} className="input-field">
                  <option value="">Select a service…</option>
                  {SERVICE_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mb-6">
                <label className="input-label" htmlFor="message">
                  Message *
                </label>
                <textarea
                  id="message"
                  rows={5}
                  {...register('message', {
                    required: 'Please write a message',
                    minLength: { value: 10, message: 'Please write at least 10 characters' },
                  })}
                  className="input-field resize-y"
                  placeholder="Tell us about your shoot idea…"
                  aria-invalid={Boolean(errors.message)}
                />
                {errors.message && <p className="input-error">{errors.message.message}</p>}
              </div>

              <button type="submit" className="btn btn-gold w-full" disabled={mutation.isPending}>
                {mutation.isPending ? (
                  <Spinner />
                ) : (
                  <>
                    <Send size={16} /> Send Message
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  )
}
