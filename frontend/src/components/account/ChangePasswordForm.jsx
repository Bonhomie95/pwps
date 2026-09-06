// src/components/account/ChangePasswordForm.jsx
import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { Check, Eye, EyeOff, KeyRound } from 'lucide-react'
import { apiErrorMessage, authAPI } from '../../lib/api'
import Spinner from '../ui/Spinner'

const MIN_LENGTH = 8

/** A password field with its own show/hide toggle. */
function PasswordField({ id, label, register, error, autoComplete, hint }) {
  const [visible, setVisible] = useState(false)

  return (
    <div>
      <label className="input-label" htmlFor={id}>
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          {...register}
          className="input-field pr-11"
          placeholder="••••••••"
          aria-invalid={Boolean(error)}
          aria-describedby={hint ? `${id}-hint` : undefined}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-subtle"
        >
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
      {error ? (
        <p className="input-error">{error.message}</p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-1 text-[11px] text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

export default function ChangePasswordForm() {
  const [justChanged, setJustChanged] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  })

  const newPassword = watch('newPassword')

  const mutation = useMutation({
    mutationFn: ({ currentPassword, newPassword: next }) =>
      authAPI.changePassword({ currentPassword, newPassword: next }),
    onSuccess: () => {
      // The existing token stays valid, so there's no need to sign back in.
      toast.success('Password updated')
      reset()
      setJustChanged(true)
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Could not update password')),
  })

  return (
    <section className="panel max-w-2xl p-6">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full border border-gold/30 bg-gold/10">
          <KeyRound size={16} className="text-gold" aria-hidden="true" />
        </span>
        <div>
          <h2 className="font-display text-xl">Change password</h2>
          <p className="mt-1 text-xs text-muted">
            You&apos;ll stay signed in on this device. Sessions on other devices are not signed out.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit((values) => mutation.mutate(values))}
        className="mt-5 grid gap-5"
        noValidate
      >
        {/* Helps password managers associate the change with the right account. */}
        <input type="text" name="username" autoComplete="username" hidden readOnly />

        <PasswordField
          id="currentPassword"
          label="Current password"
          autoComplete="current-password"
          error={errors.currentPassword}
          register={register('currentPassword', { required: 'Enter your current password' })}
        />

        <PasswordField
          id="newPassword"
          label="New password"
          autoComplete="new-password"
          hint={`At least ${MIN_LENGTH} characters.`}
          error={errors.newPassword}
          register={register('newPassword', {
            required: 'Choose a new password',
            minLength: {
              value: MIN_LENGTH,
              message: `Use at least ${MIN_LENGTH} characters`,
            },
            validate: (value, values) =>
              value !== values.currentPassword || 'New password must differ from the current one',
          })}
        />

        <PasswordField
          id="confirmPassword"
          label="Confirm new password"
          autoComplete="new-password"
          error={errors.confirmPassword}
          register={register('confirmPassword', {
            required: 'Re-enter the new password',
            validate: (value) => value === newPassword || 'Passwords do not match',
          })}
        />

        <div className="flex items-center gap-4">
          <button type="submit" className="btn btn-gold btn-sm" disabled={mutation.isPending}>
            {mutation.isPending ? <Spinner /> : 'Update password'}
          </button>

          {justChanged && !mutation.isPending && (
            <span className="flex items-center gap-1.5 text-[13px] text-success">
              <Check size={14} aria-hidden="true" /> Password changed
            </span>
          )}
        </div>
      </form>
    </section>
  )
}
