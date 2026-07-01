// src/pages/auth/LoginPage.jsx
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { Camera, Loader, Eye, EyeOff } from 'lucide-react'
import { authAPI } from '../../lib/api'
import { useAuthStore } from '../../store/authStore'

export default function LoginPage() {
  const [showPwd, setShowPwd] = useState(false)
  const { setAuth } = useAuthStore()
  const navigate = useNavigate()
  const { register, handleSubmit, formState: { errors } } = useForm()

  const mutation = useMutation({
    mutationFn: (data) => authAPI.login(data).then(r => r.data),
    onSuccess: ({ user, token }) => {
      setAuth(user, token)
      toast.success(`Welcome back, ${user.firstName}!`)
      navigate(user.role === 'ADMIN' ? '/admin' : '/')
    },
    onError: (err) => toast.error(err.response?.data?.error || 'Login failed'),
  })

  return (
    <div style={{ minHeight: '100vh', background: 'var(--black)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ width: '100%', maxWidth: 420 }}>
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, marginBottom: 32 }}>
            <Camera size={22} color="var(--gold)" />
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 20 }}>Prince White</span>
          </Link>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 36, fontWeight: 400, marginBottom: 8 }}>Welcome back</h1>
          <p style={{ fontSize: 14, color: 'var(--grey-light)' }}>Sign in to manage your bookings</p>
        </div>

        <div style={{ background: 'var(--black-2)', border: '1px solid var(--black-5)', borderRadius: 8, padding: '32px' }}>
          <form onSubmit={handleSubmit(d => mutation.mutate(d))}>
            <div style={{ marginBottom: 16 }}>
              <label className="input-label">Email</label>
              <input {...register('email', { required: true })} type="email" className="input-field" placeholder="you@email.com" autoComplete="email" />
            </div>
            <div style={{ marginBottom: 24 }}>
              <label className="input-label">Password</label>
              <div style={{ position: 'relative' }}>
                <input {...register('password', { required: true })} type={showPwd ? 'text' : 'password'} className="input-field" placeholder="••••••••" autoComplete="current-password" style={{ paddingRight: 44 }} />
                <button type="button" onClick={() => setShowPwd(!showPwd)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--grey-mid)' }}>
                  {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <button type="submit" className="btn btn-gold" disabled={mutation.isPending} style={{ width: '100%', justifyContent: 'center' }}>
              {mutation.isPending ? <Loader size={16} style={{ animation: 'spin 1s linear infinite' }} /> : 'Sign In'}
            </button>
          </form>
          <p style={{ textAlign: 'center', fontSize: 13, color: 'var(--grey-light)', marginTop: 20 }}>
            Don't have an account? <Link to="/auth/register" style={{ color: 'var(--gold)' }}>Register</Link>
          </p>
        </div>
      </motion.div>
    </div>
  )
}
