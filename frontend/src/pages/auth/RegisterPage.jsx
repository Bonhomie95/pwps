// src/pages/auth/RegisterPage.jsx
import { Link, useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { Camera, Loader } from 'lucide-react'
import { authAPI } from '../../lib/api'
import { useAuthStore } from '../../store/authStore'

export default function RegisterPage() {
  const { setAuth } = useAuthStore()
  const navigate = useNavigate()
  const { register, handleSubmit, formState: { errors } } = useForm()

  const mutation = useMutation({
    mutationFn: (data) => authAPI.register(data).then(r => r.data),
    onSuccess: ({ user, token }) => {
      setAuth(user, token)
      toast.success('Account created!')
      navigate('/')
    },
    onError: (err) => toast.error(err.response?.data?.error || 'Registration failed'),
  })

  return (
    <div style={{ minHeight: '100vh', background: 'var(--black)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} style={{ width: '100%', maxWidth: 440 }}>
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, marginBottom: 32 }}>
            <Camera size={22} color="var(--gold)" />
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 20 }}>Prince White</span>
          </Link>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 36, marginBottom: 8 }}>Create Account</h1>
          <p style={{ fontSize: 14, color: 'var(--grey-light)' }}>Book and manage your sessions easily</p>
        </div>
        <div style={{ background: 'var(--black-2)', border: '1px solid var(--black-5)', borderRadius: 8, padding: '32px' }}>
          <form onSubmit={handleSubmit(d => mutation.mutate(d))}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
              <div><label className="input-label">First Name</label><input {...register('firstName', { required: true })} className="input-field" placeholder="First name" /></div>
              <div><label className="input-label">Last Name</label><input {...register('lastName', { required: true })} className="input-field" placeholder="Last name" /></div>
            </div>
            <div style={{ marginBottom: 16 }}><label className="input-label">Email</label><input {...register('email', { required: true })} type="email" className="input-field" placeholder="you@email.com" /></div>
            <div style={{ marginBottom: 16 }}><label className="input-label">Phone</label><input {...register('phone')} className="input-field" placeholder="+234 000 000 0000" /></div>
            <div style={{ marginBottom: 24 }}><label className="input-label">Password</label><input {...register('password', { required: true, minLength: 8 })} type="password" className="input-field" placeholder="Min 8 characters" />{errors.password && <p className="input-error">Min 8 characters required</p>}</div>
            <button type="submit" className="btn btn-gold" disabled={mutation.isPending} style={{ width: '100%', justifyContent: 'center' }}>
              {mutation.isPending ? <Loader size={16} style={{ animation: 'spin 1s linear infinite' }} /> : 'Create Account'}
            </button>
          </form>
          <p style={{ textAlign: 'center', fontSize: 13, color: 'var(--grey-light)', marginTop: 20 }}>
            Already have an account? <Link to="/auth/login" style={{ color: 'var(--gold)' }}>Sign in</Link>
          </p>
        </div>
      </motion.div>
    </div>
  )
}
