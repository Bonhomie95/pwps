// src/pages/auth/RegisterPage.jsx
import { Link, useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { Camera } from 'lucide-react'
import { apiErrorMessage, authAPI } from '../../lib/api'
import { useAuthStore } from '../../store/authStore'
import PageMeta from '../../components/ui/PageMeta'
import Spinner from '../../components/ui/Spinner'

export default function RegisterPage() {
  const setAuth = useAuthStore((s) => s.setAuth)
  const navigate = useNavigate()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm()

  const mutation = useMutation({
    mutationFn: authAPI.register,
    onSuccess: ({ user, token }) => {
      setAuth(user, token)
      toast.success('Account created!')
      navigate('/', { replace: true })
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Registration failed')),
  })

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink p-5">
      <PageMeta title="Create an account" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="mb-10 text-center">
          <Link to="/" className="mb-8 inline-flex items-center gap-2.5">
            <Camera size={22} className="text-gold" aria-hidden="true" />
            <span className="font-display text-xl">Prince White</span>
          </Link>
          <h1 className="mb-2 font-display text-4xl">Create Account</h1>
          <p className="text-sm text-subtle">Book and manage your sessions easily</p>
        </div>

        <div className="panel p-8">
          <form onSubmit={handleSubmit((values) => mutation.mutate(values))} noValidate>
            <div className="mb-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="input-label" htmlFor="firstName">
                  First Name
                </label>
                <input
                  id="firstName"
                  autoComplete="given-name"
                  {...register('firstName', { required: 'First name is required' })}
                  className="input-field"
                  placeholder="First name"
                  aria-invalid={Boolean(errors.firstName)}
                />
                {errors.firstName && <p className="input-error">{errors.firstName.message}</p>}
              </div>
              <div>
                <label className="input-label" htmlFor="lastName">
                  Last Name
                </label>
                <input
                  id="lastName"
                  autoComplete="family-name"
                  {...register('lastName', { required: 'Last name is required' })}
                  className="input-field"
                  placeholder="Last name"
                  aria-invalid={Boolean(errors.lastName)}
                />
                {errors.lastName && <p className="input-error">{errors.lastName.message}</p>}
              </div>
            </div>

            <div className="mb-4">
              <label className="input-label" htmlFor="email">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                {...register('email', {
                  required: 'Email is required',
                  pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email address' },
                })}
                className="input-field"
                placeholder="you@email.com"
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
                autoComplete="tel"
                {...register('phone')}
                className="input-field"
                placeholder="+234 000 000 0000"
              />
            </div>

            <div className="mb-6">
              <label className="input-label" htmlFor="password">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="new-password"
                {...register('password', {
                  required: 'Password is required',
                  minLength: { value: 8, message: 'Use at least 8 characters' },
                })}
                className="input-field"
                placeholder="Min 8 characters"
                aria-invalid={Boolean(errors.password)}
              />
              {errors.password && <p className="input-error">{errors.password.message}</p>}
            </div>

            <button type="submit" className="btn btn-gold w-full" disabled={mutation.isPending}>
              {mutation.isPending ? <Spinner /> : 'Create Account'}
            </button>
          </form>

          <p className="mt-5 text-center text-[13px] text-subtle">
            Already have an account?{' '}
            <Link to="/auth/login" className="text-gold hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  )
}
