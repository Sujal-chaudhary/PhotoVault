import { useAuth } from '@renderer/context/AuthContext'
import { useState } from 'react'

export function AuthForm(): React.JSX.Element {
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState<string>('')
  const [password, setPassword] = useState<string>('')
  const [submitting, setSubmitting] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)
  const [infoMessage, setInfoMessage] = useState<string | null>(null)

  const { signIn, signUp } = useAuth()

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault()
    setError(null)
    setInfoMessage(null)

    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      setError('Please enter your email.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }

    setSubmitting(true)
    try {
      if (mode === 'login') {
        await signIn(trimmedEmail, password)
      } else {
        const { needsEmailConfirmation } = await signUp(trimmedEmail, password)
        if (needsEmailConfirmation) {
          setInfoMessage(
            'Account created! Check your email for a verification link before logging in'
          )
        }
      }
    } catch (err: unknown) {
      // Narrow unknown to Error so we safely surface Supabase's readable error message
      const message = err instanceof Error ? err.message : 'Authentication failed'
      setError(message)
    } finally {
      setSubmitting(false)
    }
  }

  function handleToggleMode(): void {
    setMode((prev) => (prev === 'login' ? 'signup' : 'login'))
    setError(null)
    setInfoMessage(null)
  }

  return (
    <main className="auth-shell">
      <div className="auth-card">
        <h1 className="auth-title">PhotoVault</h1>
        <p className="auth-subtitle">
          {mode === 'login' ? 'Sign in to access your vault' : 'Create a new account'}
        </p>

        {error && (
          <p className="banner banner--error" role="alert">
            {error}
          </p>
        )}

        {infoMessage && (
          <p className="banner banner--warning" role="status">
            {infoMessage}
          </p>
        )}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="auth-field">
            <label htmlFor="auth-email" className="auth-label">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              className="auth-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              disabled={submitting}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="auth-password" className="auth-label">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              className="auth-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              disabled={submitting}
              required
            />
          </div>

          <button type="submit" className="btn-primary auth-submit" disabled={submitting}>
            {submitting ? 'Please wait...' : mode === 'login' ? 'Log in' : 'Create account'}
          </button>
        </form>

        {/* type="button" ensures toggling mode never accidentally submits the form */}
        <button
          type="button"
          className="auth-toggle"
          onClick={handleToggleMode}
          disabled={submitting}
        >
          {mode === 'login' ? "Don't have an account? Sign up" : 'Already have an account? Log in'}
        </button>
      </div>
    </main>
  )
}
