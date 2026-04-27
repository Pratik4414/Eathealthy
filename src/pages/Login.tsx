import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Leaf, Lock, Sparkles } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import AuthInput from '../components/AuthInput'

const foodImage =
  'https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=1000&q=80'

export default function Login() {
  const { user, loading: authLoading, signIn, signInWithGoogle } = useAuth()
  const { pushToast } = useToast()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    document.title = 'EatHealthy Login'
  }, [])

  useEffect(() => {
    if (!authLoading && user) {
      navigate('/dashboard', { replace: true })
    }
  }, [authLoading, navigate, user])

  const validate = () => {
    const nextErrors: typeof errors = {}
    if (!email.includes('@')) nextErrors.email = 'Enter a valid email address.'
    if (password.length < 6) nextErrors.password = 'Password must be at least 6 characters.'
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!validate()) return
    try {
      setLoading(true)
      await signIn(email, password)
      pushToast('Welcome back to EatHealthy!', 'success')
      navigate('/dashboard')
    } catch (error: any) {
      console.error(error)
      const errorCode = error?.code as string | undefined

      if (errorCode === 'auth/wrong-password' || errorCode === 'auth/invalid-credential') {
        setErrors({ password: 'Incorrect password.' })
        pushToast('Incorrect password.', 'error')
      } else if (errorCode === 'auth/user-not-found') {
        setErrors({ email: 'No account found with this email.' })
        pushToast('No account found with this email.', 'error')
      } else {
        pushToast('Login failed. Please check your credentials.', 'error')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleGoogle = async () => {
    try {
      setLoading(true)
      await signInWithGoogle()
      pushToast('Signed in with Google.', 'success')
      navigate('/dashboard')
    } catch (error) {
      console.error(error)
      pushToast('Google sign-in failed. Try again.', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-premium flex min-h-screen items-center bg-base px-6 py-10">
      <motion.div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.7 }}
      >
        <div className="login-ambient-gradient h-full w-full" />
      </motion.div>
      <div className="login-glass-card relative z-10 mx-auto grid w-full max-w-6xl grid-cols-1 overflow-hidden rounded-[32px] bg-[#111827] shadow-glass lg:grid-cols-2">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.55 }}
          className="flex flex-col justify-center px-8 py-12 lg:px-14"
        >
          <div className="space-y-4">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.1 }}
              className="flex w-fit items-center gap-3"
            >
              <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/20 to-accent/20 shadow-soft border border-gray-700">
                <Leaf size={20} className="text-emerald-600" />
                <Sparkles size={12} className="absolute -right-1 -top-1 text-primary" />
              </div>
              <div>
                <p className="text-sm font-semibold tracking-wide text-gray-300">EatHealthy</p>
                <p className="text-xs text-gray-300">AI Nutrition Platform</p>
              </div>
            </motion.div>
            <h1 className="text-3xl font-semibold">Welcome to EatHealthy</h1>
            <p className="text-sm italic text-gray-300">Smart Nutrition. Smarter Physique.</p>
            <p className="text-sm text-gray-300">
              Log in to access your nutrition insights and faculty dashboard.
            </p>
          </div>
          <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
            <AuthInput
              label="Email"
              name="email"
              type="email"
              value={email}
              onChange={(value) => {
                setEmail(value)
                if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }))
              }}
              error={errors.email}
            />
            <AuthInput
              label="Password"
              name="password"
              value={password}
              onChange={(value) => {
                setPassword(value)
                if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }))
              }}
              error={errors.password}
              showToggle
            />
            <p className="flex items-center gap-2 text-xs text-gray-300">
              <Lock size={14} className="text-gray-300" />
              Secure Login | Encrypted Authentication
            </p>
            <div className="flex items-center justify-between text-sm">
              <button type="button" className="text-primary hover:underline">
                Forgot Password?
              </button>
              <Link to="/signup" className="text-gray-300 hover:text-primary">
                Create account
              </Link>
            </div>
            <button className="button-primary login-action-button w-full" type="submit" disabled={loading}>
              {loading ? 'Logging in...' : 'Login'}
            </button>
            <p className="text-center text-xs italic text-gray-300">Your transformation starts today.</p>
            <button
              type="button"
              className="button-ghost login-action-button w-full text-primary"
              onClick={handleGoogle}
              disabled={loading}
            >
              <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M43.6 20.5H42V20H24v8h11.3C33.6 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 8 3l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.3-.4-3.5z"
                />
                <path
                  fill="currentColor"
                  d="M6.3 14.7l6.6 4.8C14.7 15 19 12 24 12c3 0 5.8 1.1 8 3l5.7-5.7C34.1 6.1 29.3 4 24 4c-7.7 0-14.3 4.3-17.7 10.7z"
                />
                <path
                  fill="currentColor"
                  d="M24 44c5.2 0 10-2 13.7-5.2l-6.3-5.3c-2.1 1.6-4.7 2.5-7.4 2.5-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.5 16.2 44 24 44z"
                />
                <path
                  fill="currentColor"
                  d="M43.6 20.5H42V20H24v8h11.3c-.8 2.5-2.4 4.6-4.6 6l.1-.1 6.3 5.3C36.6 39.6 44 34 44 24c0-1.2-.1-2.3-.4-3.5z"
                />
              </svg>
              Login with Google
            </button>
          </form>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0, y: [0, -6, 0] }}
          transition={{ duration: 0.7, y: { duration: 5, repeat: Infinity, ease: 'easeInOut' } }}
          className="relative hidden lg:block"
        >
          <img src={foodImage} alt="Healthy meal" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-tr from-primary/20 via-transparent to-accent/20" />
        </motion.div>
      </div>
    </div>
  )
}
