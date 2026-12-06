import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { supabase, supabaseConfigured } from './lib/supabase'
import './App.css'

type View = 'loading' | 'signed-out' | 'owner' | 'denied' | 'unavailable' | 'reset'

function App() {
  const [view, setView] = useState<View>(supabaseConfigured ? 'loading' : 'unavailable')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const client = supabase
    if (!client) return

    const verifyOwner = async () => {
      const { data: { session } } = await client.auth.getSession()
      if (!session) {
        setView('signed-out')
        return
      }
      const { data, error } = await client.rpc('is_studio_owner')
      if (error) {
        setMessage('Could not verify the owner account. Please try again later.')
        setView('denied')
      } else if (data === true) {
        setView('owner')
      } else {
        await client.auth.signOut()
        setView('denied')
      }
    }

    void verifyOwner()
    const { data: { subscription } } = client.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        setView('reset')
        return
      }
      window.setTimeout(() => void verifyOwner(), 0)
    })
    return () => subscription.unsubscribe()
  }, [])

  const handlePasswordSignIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!supabase) return
    setBusy(true)
    setMessage('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)
    setMessage(error ? 'Sign-in failed. Check your details and try again.' : 'Checking owner access…')
  }

  const handleGoogleSignIn = async () => {
    if (!supabase) return
    setBusy(true)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    if (error) {
      setMessage('Google sign-in could not start. Please try again.')
      setBusy(false)
    }
  }

  const handleRecovery = async () => {
    if (!supabase || !email) {
      setMessage('Enter your account email first, then request a reset link.')
      return
    }
    setBusy(true)
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin })
    setBusy(false)
    setMessage(error ? 'We could not send a reset link. Check the email and try again.' : 'If this account is registered, a reset link will arrive by email.')
  }

  const handlePasswordUpdate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!supabase) return
    setBusy(true)
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    setBusy(false)
    if (error) {
      setMessage('The password could not be changed. Please request a fresh reset link.')
      return
    }
    setMessage('Password updated successfully.')
    setView('owner')
  }

  return (
    <main className="studio-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Bright Mindful Pages KDP Studio home">
          <span className="brand-mark" aria-hidden="true">B</span>
          <span>Bright Mindful Pages <strong>KDP Studio</strong></span>
        </a>
        <span className="environment">Private studio</span>
      </header>

      <section className="welcome" aria-labelledby="welcome-title">
        <p className="eyebrow">A calm place to organize your publishing research</p>
        <h1 id="welcome-title">Your studio starts here.</h1>
        <p className="intro">
          Research, book records and Drive files will come in later phases,
          with you in control of every decision.
        </p>

        {view === 'owner' ? (
          <div className="status-card" role="status"><span className="status-dot" aria-hidden="true" /><div><strong>Owner access confirmed</strong><p>Phase 1 foundation is ready for its next setup step.</p></div></div>
        ) : view === 'reset' ? (
          <div className="auth-card">
            <h2>Choose a new password</h2>
            <form onSubmit={(event) => void handlePasswordUpdate(event)}>
              <label htmlFor="new-password">New password</label>
              <input id="new-password" type="password" autoComplete="new-password" minLength={12} required value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
              <button className="primary-button" type="submit" disabled={busy}>Update password</button>
            </form>
            {message && <p className="form-message" role="status">{message}</p>}
          </div>
        ) : view === 'unavailable' ? (
          <div className="status-card" role="status"><span className="status-dot" aria-hidden="true" /><div><strong>Authentication setup pending</strong><p>Connect the Supabase project to enable owner sign-in.</p></div></div>
        ) : view === 'denied' ? (
          <div className="status-card" role="alert"><span className="status-dot" aria-hidden="true" /><div><strong>Owner access could not be confirmed</strong><p>{message || 'This account is not on the Studio owner allowlist.'}</p></div></div>
        ) : view === 'loading' ? (
          <div className="status-card" role="status"><span className="status-dot" aria-hidden="true" /><div><strong>Checking secure access…</strong></div></div>
        ) : (
          <div className="auth-card">
            <h2>Sign in to your studio</h2>
            <button className="google-button" type="button" onClick={() => void handleGoogleSignIn()} disabled={busy}>Continue with Google</button>
            <div className="divider"><span>or use email</span></div>
            <form onSubmit={(event) => void handlePasswordSignIn(event)}>
              <label htmlFor="email">Email</label>
              <input id="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
              <label htmlFor="password">Password</label>
              <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
              <button className="primary-button" type="submit" disabled={busy}>Sign in</button>
            </form>
            <button className="text-button" type="button" onClick={() => void handleRecovery()} disabled={busy}>Forgot password?</button>
            {message && <p className="form-message" role="status">{message}</p>}
            <p className="footnote">Private access by invitation. New account registration is disabled.</p>
          </div>
        )}
        <p className="footnote">No previous book records have been imported.</p>
      </section>
    </main>
  )
}

export default App
