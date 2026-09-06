// src/pages/auth/LoginPage.jsx
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { Camera, Eye, EyeOff } from 'lucide-react'
import { apiErrorMessage, authAPI } from '../../lib/api'
import { useAuthStore } from '../../store/authStore'
import PageMeta from '../../components/ui/PageMeta'
import Spinner from '../../components/ui/Spinner'

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false)
  const setAuth = useAuthStore((s) => s.setAuth)
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm()

  const mutation = useMutation({
    mutationFn: authAPI.login,
    onSuccess: ({ user, token }) => {
      setAuth(user, token)
      toast.success(`Welcome back, ${user.firstName}!`)

      // Return the user to whatever they were trying to reach, when it's a
      // safe in-app path; otherwise send them somewhere sensible for their role.
      const next = searchParams.get('next')
      const isSafeInternalPath = next?.startsWith('/') && !next.startsWith('//')
      navigate(isSafeInternalPath ? next : user.role === 'ADMIN' ? '/admin' : '/', { replace: true })
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Login failed')),
  })

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink p-5">
      <PageMeta title="Sign in" />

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
          <h1 className="mb-2 font-display text-4xl">Welcome back</h1>
          <p className="text-sm text-subtle">Sign in to manage your bookings</p>
        </div>

        <div className="panel p-8">
          <form onSubmit={handleSubmit((values) => mutation.mutate(values))} noValidate>
            <div className="mb-4">
              <label className="input-label" htmlFor="email">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                {...register('email', { required: 'Email is required' })}
                className="input-field"
                placeholder="you@email.com"
                aria-invalid={Boolean(errors.email)}
              />
              {errors.email && <p className="input-error">{errors.email.message}</p>}
            </div>

            <div className="mb-6">
              <label className="input-label" htmlFor="password">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  {...register('password', { required: 'Password is required' })}
                  className="input-field pr-11"
                  placeholder="••••••••"
                  aria-invalid={Boolean(errors.password)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-subtle"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <p className="input-error">{errors.password.message}</p>}
            </div>

            <button type="submit" className="btn btn-gold w-full" disabled={mutation.isPending}>
              {mutation.isPending ? <Spinner /> : 'Sign In'}
            </button>
          </form>

          <p className="mt-5 text-center text-[13px] text-subtle">
            Don&apos;t have an account?{' '}
            <Link to="/auth/register" className="text-gold hover:underline">
              Register
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  )
}
