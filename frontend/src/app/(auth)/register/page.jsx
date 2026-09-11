'use client';

// src/app/(auth)/register/page.jsx
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Gift, PackageCheck, BadgeCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import OtpTimer from '@/components/ui/OtpTimer';

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();

  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '', confirmPassword: '', mobile: '' });
  const [accept, setAccept] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState('form');
  const [otp, setOtp] = useState('');
  const { verifyOTP, requestVerificationOTP, refreshUser } = useAuth();

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) return setError('Passwords do not match');
    if (form.password.length < 6) return setError('Password must be at least 6 characters');
    if (!accept) return setError('Please accept the Terms & Conditions');
    setLoading(true);
    try {
      await register(`${form.firstName} ${form.lastName}`.trim(), form.email, form.password, form.mobile || undefined);
      setStep('decision');
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyNow = async () => {
    setLoading(true);
    try {
      await requestVerificationOTP();
      setOtp('');
      setStep('otp');
    } catch (err) {
      toast.error(err.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyLater = () => {
    router.push('/');
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    if (otp.length !== 6) return setError('Please enter a 6-digit OTP');
    setLoading(true);
    try {
      await verifyOTP({ email: form.email, otp, purpose: 'verify_email' });
      router.push('/');
    } catch (err) {
      setError(err.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Brand panel */}
      <div className="hidden lg:flex flex-col justify-between bg-ink text-paper p-12">
        <Link href="/" className="flex items-center gap-2 font-display text-2xl font-semibold">
          GroceryHub<span className="w-2 h-2 rounded-full bg-accent -mb-0.5" />
        </Link>
        <div>
          <h2 className="text-paper text-[clamp(2rem,3vw,3rem)] leading-tight">Good food,<br />less effort.</h2>
          <p className="text-paper/70 mt-4 max-w-[38ch]">Create your account and start enjoying fresh groceries, exclusive deals, and fast delivery.</p>
          <div className="flex flex-col gap-3 mt-8">
            {[
              { icon: Gift, t: 'Welcome discount on your first order' },
              { icon: PackageCheck, t: 'Track every order in one place' },
              { icon: BadgeCheck, t: 'Save your favourites for next time' },
            ].map(({ icon: Icon, t }) => (
              <div key={t} className="flex items-center gap-3 text-sm text-paper/85">
                <Icon size={18} className="text-[oklch(0.75_0.08_45)]" /> {t}
              </div>
            ))}
          </div>
        </div>
        <span className="text-meta text-paper/50">© {new Date().getFullYear()} GroceryHub</span>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm">
          <h1 className="text-3xl mb-1">Create account</h1>
          <p className="text-ink-2 text-sm mb-8">Fill in your details to get started.</p>

          {error && (
            <div className="text-sm text-accent border border-accent/30 bg-accent-wash rounded-sm px-3 py-2 mb-4">
              {error}
            </div>
          )}

          {step === 'form' && (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-4">
                <Field label="First name *" value={form.firstName} onChange={set('firstName')} required />
                <Field label="Last name *" value={form.lastName} onChange={set('lastName')} required />
              </div>
              <Field label="Email address *" type="email" value={form.email} onChange={set('email')} pattern="[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$" title="Please enter a valid email address" required />

              <label className="flex flex-col gap-1.5">
                <span className="text-eyebrow uppercase font-semibold text-muted">Mobile</span>
                <div className="flex">
                  <span className="grid place-items-center px-3 border border-r-0 border-line rounded-l-sm text-sm text-muted bg-surface-2">+91</span>
                  <input value={form.mobile}
                    onChange={(e) => setForm((f) => ({ ...f, mobile: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
                    placeholder="9876543210" className="field rounded-l-none w-full" maxLength={10} pattern="[6-9][0-9]{9}" title="Please enter a valid 10-digit mobile number starting with 6-9" />
                </div>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-eyebrow uppercase font-semibold text-muted">Password *</span>
                <div className="relative">
                  <input type={showPw ? 'text' : 'password'} value={form.password} onChange={set('password')}
                    placeholder="Min. 6 characters" className="field pr-11" required />
                  <button type="button" onClick={() => setShowPw((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink">
                    {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </label>

              <Field label="Confirm password *" type={showPw ? 'text' : 'password'}
                value={form.confirmPassword} onChange={set('confirmPassword')} required />

              <label className="flex items-start gap-2.5 text-sm text-ink-2 mt-1">
                <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)}
                  className="mt-1 accent-[var(--accent)]" required />
                <span>
                  I agree to the <Link href="/pages/terms" className="text-ink font-semibold underline">Terms</Link> and{' '}
                  <Link href="/pages/privacy-policy" className="text-ink font-semibold underline">Privacy Policy</Link>
                </span>
              </label>

              <button type="submit" disabled={loading} className="btn btn-primary w-full mt-1">
                {loading ? 'Creating account…' : 'Create account'}
              </button>
            </form>
          )}

          {step === 'decision' && (
            <div className="flex flex-col gap-6 items-center text-center">
              <div className="w-16 h-16 bg-accent-wash text-accent rounded-full flex items-center justify-center">
                <PackageCheck size={32} />
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Account Created Successfully!</h3>
                <p className="text-sm text-ink-2">
                  Your account is currently <span className="font-semibold text-amber-600">pending verification</span>. 
                  Unverified accounts will be permanently deleted in 24 hours.
                </p>
              </div>
              <div className="w-full flex flex-col gap-3">
                <button onClick={handleVerifyNow} disabled={loading} className="btn btn-primary w-full">
                  {loading ? 'Sending code...' : 'Verify Now (Recommended)'}
                </button>
                <button onClick={handleVerifyLater} disabled={loading} className="btn border border-line hover:bg-surface-2 w-full">
                  Verify Later
                </button>
              </div>
            </div>
          )}

          {step === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="flex flex-col gap-4">
              <p className="text-sm text-ink-2 mb-2">We sent a 6-digit code to <strong>{form.email}</strong>. Please enter it below.</p>
              <label className="flex flex-col gap-1.5">
                <span className="text-eyebrow uppercase font-semibold text-muted">6-Digit Code</span>
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="field text-center tracking-widest font-mono text-lg"
                  maxLength={6}
                  required
                  autoFocus
                />
                <OtpTimer onResend={handleVerifyNow} loading={loading} />
              </label>
              <button type="submit" disabled={loading || otp.length !== 6} className="btn btn-primary w-full mt-1">
                {loading ? 'Verifying…' : 'Verify & Continue'}
              </button>
            </form>
          )}

          <p className="text-sm text-ink-2 text-center mt-8">
            Already have an account? <Link href="/login" className="text-ink font-semibold underline">Log in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

function Field({ label, ...props }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-eyebrow uppercase font-semibold text-muted">{label}</span>
      <input {...props} className="field" />
    </label>
  );
}