import { useState, FormEvent, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { API_URL } from '../../utils/constants'
import { getPasswordError, getPasswordStrength } from '../../utils/helpers'
import RegisterLeftPanel from './RegisterLeftPanel'

// ── Step indicator ────────────────────────────────────────────────────────────
function StepIndicator({ current }: { current: number }) {
  const steps = ['Account', 'Profile', 'Done']
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 0, marginBottom: 32 }}>
      {steps.map((label, i) => {
        const done = i < current
        const active = i === current
        return (
          <div key={label} style={{ display: 'flex', alignItems: 'center', flex: i < steps.length - 1 ? 1 : 'none' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  background: done
                    ? 'rgba(99,91,255,0.25)'
                    : active
                    ? 'linear-gradient(135deg,#6366f1,#a855f7)'
                    : 'rgba(99,102,241,0.06)',
                  border: done
                    ? '1px solid rgba(99,102,241,0.4)'
                    : active
                    ? 'none'
                    : '1px solid rgba(99,102,241,0.12)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 13,
                  fontWeight: 700,
                  color: done ? '#818cf8' : active ? '#fff' : '#1e2540',
                  transition: 'all .3s',
                }}
              >
                {done ? '✓' : i + 1}
              </div>
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  letterSpacing: '0.4px',
                  color: active ? '#6366f1' : done ? '#4a5280' : '#1a1f3a',
                  transition: 'color .3s',
                }}
              >
                {label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div
                style={{
                  flex: 1,
                  height: 1,
                  marginBottom: 18,
                  background: done
                    ? 'rgba(99,102,241,0.5)'
                    : i < current
                    ? 'linear-gradient(90deg,#6366f1,rgba(99,102,241,0.2))'
                    : 'rgba(99,102,241,0.1)',
                  transition: 'background .4s',
                }}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}

// ── Eye toggle icon ───────────────────────────────────────────────────────────
function EyeIcon({ open }: { open: boolean }) {
  return open ? (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ) : (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

// ── Input field wrapper ───────────────────────────────────────────────────────
function Field({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <label
        style={{
          fontSize: 11,
          fontWeight: 600,
          color: 'var(--text-muted)',
          letterSpacing: '0.3px',
          textTransform: 'uppercase',
        }}
      >
        {label}
      </label>
      {children}
    </div>
  )
}

// ── Main Register component ───────────────────────────────────────────────────
export default function Register() {
  const navigate = useNavigate()
  const { register } = useAuth()
  const [step, setStep] = useState(0)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'EMPLOYEE',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
    setError('')
  }

  // Step 1 → Step 2 validation
  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name.trim()) { setError('Please enter your full name'); return }
    if (!formData.email.trim()) { setError('Please enter your email'); return }
    setError('')
    setStep(1)
  }

  // Final submit
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match')
      return
    }
    if (passwordError) {
      setError(passwordError)
      return
    }
    setIsLoading(true)
    setError('')
    try {
      await register({
        name: formData.name,
        email: formData.email,
        password: formData.password,
        role: formData.role,
      })
      setStep(2)
      setTimeout(() => navigate('/dashboard'), 1200)
    } catch (err: unknown) {
      const error = err as {
        message?: string
        response?: { data?: { message?: string, errors?: { msg: string }[] } }
      }
      setError(
        error.response?.data?.errors?.[0]?.msg ||
          error.response?.data?.message ||
          (!error.response
            ? 'Could not reach the server. Check that the backend is running and connected to the database.'
            : 'Registration failed. Please try again.')
      )
    } finally {
      setIsLoading(false)
    }
  }

  const passwordError = getPasswordError(formData.password)
  const strength = getPasswordStrength(formData.password)

  // Shared input style
  const inputStyle: React.CSSProperties = {
    width: '100%',
    boxSizing: 'border-box',
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: 10,
    padding: '11px 14px',
    fontSize: 13,
    color: 'var(--text-primary)',
    outline: 'none',
    fontFamily: 'inherit',
    transition: 'border .2s',
  }

  return (
    <div
      className="min-h-screen flex"
      style={{ background: 'var(--bg-primary)' }}
    >
      <style>{`
        @keyframes regFadeUp {
          from { opacity: 0; transform: translateY(14px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes regPulse { 0%,100%{opacity:.5} 50%{opacity:1} }
        @keyframes regSpin  { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        @keyframes regPop   {
          0%   { opacity:0; transform:scale(.7); }
          70%  { transform:scale(1.1); }
          100% { opacity:1; transform:scale(1); }
        }
        .reg-fade { animation: regFadeUp .45s ease both; }
        .reg-input-dark {
          background: rgba(255,255,255,0.04) !important;
          border: 1px solid rgba(255,255,255,0.1) !important;
          color: var(--text-primary) !important;
        }
        .reg-input-dark:focus {
          border-color: rgba(99,91,255,0.6) !important;
          background: rgba(99,91,255,0.05) !important;
        }
        .reg-input-dark::placeholder { color: rgba(226,226,240,0.28) !important; }
        .reg-input-dark option { background: #111218; color: #f9fafb; }
      `}</style>

      {/* ── Left Panel ── */}
      <RegisterLeftPanel />


      {/* ── Right Panel ── */}
      <div
        className="w-full lg:w-[520px] flex items-center justify-center p-8 overflow-y-auto"
        style={{ background: '#0a0b0f' }}
      >
        <div style={{ width: '100%', maxWidth: 380, padding: '32px 0' }}>

          {/* Mobile logo */}
          <div
            className="flex lg:hidden items-center gap-3 justify-center"
            style={{ marginBottom: 32 }}
          >
            <div
              style={{
                width: 36,
                height: 36,
                background: 'linear-gradient(135deg,#6366f1,#a855f7)',
                borderRadius: 10,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: 17,
                color: '#fff',
              }}
            >
              O
            </div>
            <span style={{ fontWeight: 700, fontSize: 18, color: '#f1f5f9' }}>
              mniWork
            </span>
          </div>

          {/* Step indicator */}
          <StepIndicator current={step} />

          {/* ════════════════════════════
              STEP 0 — Account details
          ════════════════════════════ */}
          {step === 0 && (
            <form
              key="step0"
              className="reg-fade"
              onSubmit={handleNextStep}
              style={{ display: 'flex', flexDirection: 'column', gap: 0 }}
            >
              {/* Badge + heading */}
              <div style={{ marginBottom: 24 }}>
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    background: 'rgba(99,102,241,0.1)',
                    border: '1px solid rgba(99,102,241,0.22)',
                    borderRadius: 20,
                    padding: '4px 12px',
                    fontSize: 11,
                    fontWeight: 600,
                    color: '#818cf8',
                    marginBottom: 12,
                  }}
                >
                  <span
                    style={{
                      width: 5,
                      height: 5,
                      borderRadius: '50%',
                      background: '#6366f1',
                      display: 'inline-block',
                      animation: 'regPulse 1.8s infinite',
                    }}
                  />
                  Step 1 of 2
                </div>
                <h2
                  style={{
                    margin: '0 0 6px',
                    fontSize: 26,
                    fontWeight: 800,
                    color: '#f1f5f9',
                    letterSpacing: '-0.5px',
                  }}
                >
                  Create your account
                </h2>
                <p style={{ margin: 0, fontSize: 13, color: '#2d3560', lineHeight: 1.6 }}>
                  Join thousands of teams already on OmniWork
                </p>
              </div>

              {/* Error */}
              {error && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '12px 14px',
                    background: 'rgba(239,68,68,0.08)',
                    border: '1px solid rgba(239,68,68,0.2)',
                    borderRadius: 10,
                    marginBottom: 16,
                  }}
                >
                  <div
                    style={{
                      width: 18,
                      height: 18,
                      background: '#ef4444',
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <span style={{ color: '#fff', fontSize: 10, fontWeight: 800 }}>!</span>
                  </div>
                  <p style={{ margin: 0, color: '#f87171', fontSize: 13 }}>{error}</p>
                </div>
              )}

              {/* Google */}
              <button
                type="button"
                onClick={() => (window.location.href = `${API_URL}/api/auth/google`)}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  padding: '12px',
                  borderRadius: 12,
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  color: '#c7d2fe',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  marginBottom: 20,
                  transition: 'all .2s',
                }}
              >
                <svg width="17" height="17" viewBox="0 0 18 18" fill="none">
                  <path d="M17.64 9.205c0-.639-.057-1.252-.164-1.841H9v3.481h4.844a4.14 4.14 0 01-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/>
                  <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 009 18z" fill="#34A853"/>
                  <path d="M3.964 10.71A5.41 5.41 0 013.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 000 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" fill="#FBBC05"/>
                  <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 00.957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335"/>
                </svg>
                Continue with Google
              </button>

              {/* Divider */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  marginBottom: 20,
                }}
              >
                <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.06)' }} />
                <span style={{ fontSize: 11, color: '#1e2540', letterSpacing: '0.8px', fontWeight: 500 }}>OR</span>
                <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.06)' }} />
              </div>

              {/* Fields */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 20 }}>
                {/* Name + Role */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <Field label="Full name">
                    <input
                      className="reg-input-dark"
                      style={inputStyle}
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      placeholder="Ninad Gawade"
                      required
                      autoComplete="name"
                    />
                  </Field>
                  <Field label="Role">
                    <select
                      className="reg-input-dark"
                      style={{
                        ...inputStyle,
                        appearance: 'none',
                        colorScheme: 'dark',
                        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%236366f1' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,
                        backgroundRepeat: 'no-repeat',
                        backgroundPosition: 'right 12px center',
                        cursor: 'pointer',
                      }}
                      name="role"
                      value={formData.role}
                      onChange={handleChange}
                    >
                      <option value="EMPLOYEE">Employee</option>
                      <option value="MANAGER">Manager</option>
                      <option value="ADMIN">Admin</option>
                    </select>
                  </Field>
                </div>

                {/* Email */}
                <Field label="Work email">
                  <input
                    className="reg-input-dark"
                    style={inputStyle}
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="you@company.com"
                    required
                    autoComplete="email"
                  />
                </Field>
              </div>

              {/* Next CTA */}
              <button
                type="submit"
                style={{
                  width: '100%',
                  padding: '13px',
                  borderRadius: 12,
                  background: 'linear-gradient(135deg,#6366f1,#a855f7)',
                  border: 'none',
                  color: '#fff',
                  fontSize: 14,
                  fontWeight: 700,
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  letterSpacing: '-0.1px',
                  marginBottom: 16,
                }}
              >
                Continue →
              </button>

              {/* Social proof */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  marginBottom: 14,
                }}
              >
                <div style={{ display: 'flex' }}>
                  {['RS', 'AK', 'PM', 'MN'].map((init, i) => (
                    <div
                      key={init}
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: '50%',
                        background: 'rgba(99,102,241,0.2)',
                        border: '2px solid #0a0b0f',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 8,
                        fontWeight: 800,
                        color: '#818cf8',
                        marginLeft: i ? -6 : 0,
                      }}
                    >
                      {init}
                    </div>
                  ))}
                </div>
                <span style={{ fontSize: 11, color: '#2d3560' }}>+2,400 teams onboarded</span>
              </div>

              <p style={{ textAlign: 'center', fontSize: 12, color: '#1e2540', margin: 0 }}>
                Already have an account?{' '}
                <Link
                  to="/login"
                  style={{ color: '#6366f1', fontWeight: 600, textDecoration: 'none' }}
                >
                  Sign in
                </Link>
              </p>
            </form>
          )}

          {/* ════════════════════════════
              STEP 1 — Set password
          ════════════════════════════ */}
          {step === 1 && (
            <form
              key="step1"
              className="reg-fade"
              onSubmit={handleSubmit}
              style={{ display: 'flex', flexDirection: 'column', gap: 0 }}
            >
              <div style={{ marginBottom: 24 }}>
                <button
                  type="button"
                  onClick={() => { setStep(0); setError('') }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    background: 'rgba(99,102,241,0.08)',
                    border: '1px solid rgba(99,102,241,0.2)',
                    borderRadius: 20,
                    padding: '4px 12px',
                    fontSize: 11,
                    fontWeight: 600,
                    color: '#818cf8',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                    marginBottom: 12,
                  }}
                >
                  ← Back
                </button>
                <h2
                  style={{
                    margin: '0 0 6px',
                    fontSize: 26,
                    fontWeight: 800,
                    color: '#f1f5f9',
                    letterSpacing: '-0.5px',
                  }}
                >
                  Secure your account
                </h2>
                <p style={{ margin: 0, fontSize: 13, color: '#2d3560', lineHeight: 1.6 }}>
                  Hey <span style={{ color: '#818cf8' }}>{formData.name.split(' ')[0]}</span>, choose a strong password
                </p>
              </div>

              {/* Error */}
              {error && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '12px 14px',
                    background: 'rgba(239,68,68,0.08)',
                    border: '1px solid rgba(239,68,68,0.2)',
                    borderRadius: 10,
                    marginBottom: 16,
                  }}
                >
                  <div
                    style={{
                      width: 18,
                      height: 18,
                      background: '#ef4444',
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <span style={{ color: '#fff', fontSize: 10, fontWeight: 800 }}>!</span>
                  </div>
                  <p style={{ margin: 0, color: '#f87171', fontSize: 13 }}>{error}</p>
                </div>
              )}

              {/* Who am I card */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  background: 'rgba(99,102,241,0.06)',
                  border: '1px solid rgba(99,102,241,0.18)',
                  borderRadius: 12,
                  padding: '12px 14px',
                  marginBottom: 20,
                }}
              >
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg,#6366f1,#a855f7)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 13,
                    fontWeight: 800,
                    color: '#fff',
                    flexShrink: 0,
                  }}
                >
                  {formData.name.charAt(0).toUpperCase() || '?'}
                </div>
                <div>
                  <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: '#c7d2fe' }}>
                    {formData.name}
                  </p>
                  <p style={{ margin: 0, fontSize: 11, color: '#3d4880' }}>
                    {formData.email} · {formData.role.charAt(0) + formData.role.slice(1).toLowerCase()}
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 20 }}>
                {/* Password */}
                <Field label="Password">
                  <div style={{ position: 'relative' }}>
                    <input
                      className="reg-input-dark"
                      style={{ ...inputStyle, paddingRight: 42 }}
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="Min. 8 characters"
                      aria-describedby="password-requirements"
                      required
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      style={{
                        position: 'absolute',
                        right: 12,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: '#3d4880',
                        display: 'flex',
                        padding: 0,
                      }}
                      tabIndex={-1}
                    >
                      <EyeIcon open={showPassword} />
                    </button>
                  </div>
                  <div id="password-requirements" aria-live="polite" style={{ marginTop: 8, fontSize: 13, color: '#a5b4fc' }}>
                    {formData.password
                      ? passwordError || 'Password requirements met'
                      : 'Use at least 8 characters, including an uppercase letter and a number.'}
                  </div>
                  {/* Strength bar */}
                  {formData.password && (
                    <div style={{ display: 'flex', gap: 4, marginTop: 8, alignItems: 'center' }}>
                      {[0, 1, 2, 3].map((i) => (
                        <div
                          key={i}
                          style={{
                            flex: 1,
                            height: 3,
                            borderRadius: 2,
                            background: i < (strength.level ?? 0)
                              ? strength.color
                              : 'rgba(255,255,255,0.08)',
                            transition: 'background .3s',
                          }}
                        />
                      ))}
                      <span style={{ fontSize: 10, color: strength.color, fontWeight: 600, marginLeft: 6, whiteSpace: 'nowrap' }}>
                        {strength.label}
                      </span>
                    </div>
                  )}
                </Field>

                {/* Confirm password */}
                <Field label="Confirm password">
                  <input
                    className="reg-input-dark"
                    style={{
                      ...inputStyle,
                      borderColor:
                        formData.confirmPassword && formData.confirmPassword !== formData.password
                          ? 'rgba(239,68,68,0.5)'
                          : undefined,
                    }}
                    type="password"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Re-enter your password"
                    required
                    autoComplete="new-password"
                  />
                  {formData.confirmPassword && formData.confirmPassword === formData.password && (
                    <p style={{ margin: 0, fontSize: 11, color: '#22c55e', marginTop: 4 }}>
                      ✓ Passwords match
                    </p>
                  )}
                </Field>
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={isLoading}
                style={{
                  width: '100%',
                  padding: '13px',
                  borderRadius: 12,
                  background: 'linear-gradient(135deg,#6366f1,#a855f7)',
                  border: 'none',
                  color: '#fff',
                  fontSize: 14,
                  fontWeight: 700,
                  cursor: isLoading ? 'not-allowed' : 'pointer',
                  fontFamily: 'inherit',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  opacity: isLoading ? 0.8 : 1,
                  marginBottom: 16,
                }}
              >
                {isLoading ? (
                  <div
                    style={{
                      width: 18,
                      height: 18,
                      border: '2px solid rgba(255,255,255,0.3)',
                      borderTopColor: '#fff',
                      borderRadius: '50%',
                      animation: 'regSpin .7s linear infinite',
                    }}
                  />
                ) : (
                  'Create account'
                )}
              </button>

              <p style={{ textAlign: 'center', fontSize: 11, color: '#1a2040', margin: 0 }}>
                By creating an account you agree to our{' '}
                <a href="#" style={{ color: '#6366f1', textDecoration: 'underline' }}>Terms</a>
                {' '}and{' '}
                <a href="#" style={{ color: '#6366f1', textDecoration: 'underline' }}>Privacy Policy</a>
              </p>
            </form>
          )}

          {/* ════════════════════════════
              STEP 2 — Success
          ════════════════════════════ */}
          {step === 2 && (
            <div
              key="step2"
              className="reg-fade"
              style={{ textAlign: 'center', padding: '20px 0' }}
            >
              <div
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg,#6366f1,#a855f7)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 32,
                  margin: '0 auto 24px',
                  animation: 'regPop .5s ease both',
                }}
              >
                ✓
              </div>
              <h2 style={{ margin: '0 0 8px', fontSize: 26, fontWeight: 800, color: '#f1f5f9', letterSpacing: '-0.5px' }}>
                You're in!
              </h2>
              <p style={{ margin: '0 0 24px', fontSize: 13, color: '#3d4880', lineHeight: 1.6 }}>
                Welcome to OmniWork, {formData.name.split(' ')[0]}.<br />
                Redirecting you to your dashboard…
              </p>
              <div
                style={{
                  height: 3,
                  background: 'rgba(255,255,255,0.06)',
                  borderRadius: 2,
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    background: 'linear-gradient(90deg,#6366f1,#a855f7)',
                    borderRadius: 2,
                    animation: 'regFill 1.2s ease forwards',
                  }}
                />
              </div>
              <style>{`
                @keyframes regFill { from{width:0} to{width:100%} }
              `}</style>
            </div>
          )}

        </div>
      </div>
    </div>
  )
}
