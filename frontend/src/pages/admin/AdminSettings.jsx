// src/pages/admin/AdminSettings.jsx
import { useEffect } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { Save } from 'lucide-react'
import { adminAPI, apiErrorMessage } from '../../lib/api'
import PageMeta from '../../components/ui/PageMeta'
import Spinner, { PageLoader } from '../../components/ui/Spinner'
import ChangePasswordForm from '../../components/account/ChangePasswordForm'

const GROUPS = [
  {
    title: 'Studio',
    fields: [
      { key: 'studio_name', label: 'Studio Name' },
      { key: 'studio_tagline', label: 'Tagline' },
      { key: 'studio_address', label: 'Address' },
    ],
  },
  {
    title: 'Contact',
    hint: 'These appear in the site footer and on the contact page.',
    fields: [
      { key: 'studio_phone', label: 'Phone Number', type: 'tel' },
      { key: 'studio_email', label: 'Public Email', type: 'email' },
      { key: 'studio_whatsapp', label: 'WhatsApp Number', type: 'tel' },
    ],
  },
  {
    title: 'Social',
    hint: 'Leave a field blank to hide that icon.',
    fields: [
      { key: 'studio_instagram', label: 'Instagram URL', type: 'url' },
      { key: 'studio_facebook', label: 'Facebook URL', type: 'url' },
      { key: 'studio_twitter', label: 'Twitter / X URL', type: 'url' },
    ],
  },
  {
    title: 'Booking rules',
    fields: [
      {
        key: 'booking_daily_studio_limit',
        label: 'Studio shoots per day',
        type: 'number',
        hint: 'Blank means 5. Enter 0 for no limit. Services that are not studio shoots do not count.',
      },
      {
        key: 'booking_advance_days',
        label: 'Clients book at least this many days ahead',
        type: 'number',
        min: 1,
        hint: 'Blank means 1.',
      },
      {
        key: 'booking_max_future_days',
        label: 'Clients book at most this many days ahead',
        type: 'number',
        hint: 'Blank or 0 for no limit. Weddings are often booked a year ahead.',
      },
      {
        key: 'booking_reschedule_notice_days',
        label: 'Clients can move a session until this many days before it',
        type: 'number',
        min: 1,
        hint: 'Blank means 1. You can move a booking at any time.',
      },
    ],
  },
]

const ALL_KEYS = GROUPS.flatMap((group) => group.fields.map((field) => field.key))

export default function AdminSettings() {
  const queryClient = useQueryClient()

  const { data, isPending } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: adminAPI.getSettings,
  })

  const {
    register,
    handleSubmit,
    reset,
    formState: { isDirty },
  } = useForm({
    defaultValues: Object.fromEntries(ALL_KEYS.map((key) => [key, ''])),
  })

  useEffect(() => {
    if (!data?.settings) return
    // Only feed back keys this form owns, so unrelated settings aren't blanked.
    reset(Object.fromEntries(ALL_KEYS.map((key) => [key, data.settings[key] ?? ''])))
  }, [data, reset])

  const saveMutation = useMutation({
    mutationFn: adminAPI.updateSettings,
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['admin-settings'] })
      queryClient.invalidateQueries({ queryKey: ['public-settings'] })
      reset(Object.fromEntries(ALL_KEYS.map((key) => [key, result.settings?.[key] ?? ''])))
      toast.success('Settings saved')
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Save failed')),
  })

  if (isPending) return <PageLoader label="Loading settings…" />

  return (
    <>
      <form onSubmit={handleSubmit((values) => saveMutation.mutate(values))}>
        <PageMeta title="Settings — Admin" />

        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl">Site Settings</h1>
            {isDirty && <p className="mt-1 text-[13px] text-gold">You have unsaved changes</p>}
          </div>
          <button type="submit" className="btn btn-gold btn-sm" disabled={saveMutation.isPending}>
            {saveMutation.isPending ? (
              <Spinner />
            ) : (
              <>
                <Save size={15} /> Save Settings
              </>
            )}
          </button>
        </header>

        <div className="grid max-w-2xl gap-5">
          {GROUPS.map((group) => (
            <section key={group.title} className="panel p-6">
              <h2 className="font-display text-xl">{group.title}</h2>
              {group.hint && <p className="mt-1 text-xs text-muted">{group.hint}</p>}

              <div className="mt-5 grid gap-5">
                {group.fields.map(({ key, label, type, hint, min = 0 }) => (
                  <div key={key}>
                    <label className="input-label" htmlFor={key}>
                      {label}
                    </label>
                    <input
                      id={key}
                      type={type ?? 'text'}
                      min={type === 'number' ? min : undefined}
                      {...register(key)}
                      aria-describedby={hint && `${key}-hint`}
                      className="input-field"
                    />
                    {hint && (
                      <p id={`${key}-hint`} className="mt-1.5 text-[13px] text-subtle">
                        {hint}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </form>

      <div className="mt-5">
        <ChangePasswordForm />
      </div>
    </>
  )
}
