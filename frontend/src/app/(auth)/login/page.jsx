'use client';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, Truck, Zap, BadgeCheck } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/context/AuthContext';
import OtpTimer from '@/components/ui/OtpTimer';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, requestMobileOTP, requestEmailOTP, verifyOTP } = useAuth();

  const [mode, setMode] = useState('email');
  const [emailLoginMethod, setEmailLoginMethod] = useState('password'); // 'password' or 'otp'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (searchParams.get('expired') === 'true') {
      toast.error('Your session has expired. Please log in again.', { duration: 4000 });
      router.replace('/login');
    }
  }, [searchParams, router]);

  const wrap = (fn) => async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    try { 
      await fn(); 
      // Do not set loading to false here if successful, 
      // because we are navigating away. Setting state here can cancel the router.push()
    } catch (err) { 
      setError(err.message || 'Something went wrong'); 
      setLoading(false);
    }
  };

  const handleEmailLogin = wrap(async () => { await login(email, password, rememberMe); });
  const handleRequestEmailOTP = wrap(async () => { await requestEmailOTP(email); setOtpSent(true); setOtp(''); setLoading(false); });
  const handleVerifyEmailOTP = wrap(async () => { await verifyOTP({ email, otp, purpose: 'verify_email_login' }); });
  const handleRequestOTP = wrap(async () => { await requestMobileOTP(mobile); setOtpSent(true); setOtp(''); setLoading(false); });
  const handleVerifyOTP = wrap(async () => { await verifyOTP({ mobile, otp, purpose: 'verify_mobile' }); });

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Brand panel */}
      <div className="hidden lg:flex flex-col justify-between bg-ink text-paper p-12">
        <Link href="/" className="flex items-center gap-2 font-display text-2xl font-semibold">
          GroceryHub<span className="w-2 h-2 rounded-full bg-accent -mb-0.5" />
        </Link>
        <div>
          <h2 className="text-paper text-[clamp(2rem,3vw,3rem)] leading-tight">Fresh, without<br />the wait.</h2>
          <p className="text-paper/70 mt-4 max-w-[38ch]">Shop 10,000+ products with same-day delivery across the city.</p>
          <div className="flex flex-col gap-3 mt-8">
            {[
              { icon: Truck, t: 'Free delivery over ₹499' },
              { icon: Zap, t: 'Delivered in 2 to 4 hours' },
              { icon: BadgeCheck, t: 'Fresh, quality guaranteed' },
            ].map(({ icon: Icon, t }) => (
              <div key={t} className="flex items-center gap-3 text-sm text-paper/85">
                <Icon size={18} className="flash-sale-label" /> {t}
              </div>
            ))}
          </div>
        </div>
        <span className="text-meta text-paper/50">© {new Date().getFullYear()} GroceryHub</span>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm">
          <h1 className="text-3xl mb-1">Welcome back</h1>
          <p className="text-ink-2 text-sm mb-8">Log in to continue shopping.</p>

          {/* Mode toggle */}
          <div className="flex p-1 bg-surface-2 rounded-sm mb-6">
            {[['email', 'Email'], ['mobile', 'Mobile']].map(([val, label]) => (
              <button suppressHydrationWarning key={val} onClick={() => { setMode(val); setError(''); setOtpSent(false); }}
                className={`flex-1 py-2 rounded-sm text-sm font-semibold transition-colors ${
                  mode === val ? 'bg-paper text-ink shadow-subtle' : 'text-muted hover:text-ink'
                }`}>
                {label}
              </button>
            ))}
          </div>

          {error && (
            <div className="text-sm text-accent border border-accent/30 bg-accent-wash rounded-sm px-3 py-2 mb-4">
              {error}
            </div>
          )}

          {mode === 'email' ? (
            <div className="flex flex-col gap-4">
              <div className="flex bg-surface-2 p-1 rounded-sm">
                {[['password', 'Password'], ['otp', 'OTP']].map(([val, label]) => (
                  <button suppressHydrationWarning key={val} onClick={() => { setEmailLoginMethod(val); setError(''); setOtpSent(false); }}
                    className={`flex-1 py-1.5 rounded-sm text-xs font-semibold transition-colors ${
                      emailLoginMethod === val ? 'bg-paper text-ink shadow-subtle' : 'text-muted hover:text-ink'
                    }`}>
                    {label}
                  </button>
                ))}
              </div>

              {emailLoginMethod === 'password' ? (
                <form onSubmit={handleEmailLogin} className="flex flex-col gap-4">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-eyebrow uppercase font-semibold text-muted">Email</span>
                    <input suppressHydrationWarning type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com" className="field" pattern="[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$" title="Please enter a valid email address" required />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-eyebrow uppercase font-semibold text-muted">Password</span>
                    <div className="relative">
                      <input suppressHydrationWarning type={showPw ? 'text' : 'password'} value={password}
                        onChange={(e) => setPassword(e.target.value)} placeholder="Your password"
                        className="field pr-11" required />
                      <button suppressHydrationWarning type="button" onClick={() => setShowPw((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink">
                        {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </label>
                  <div className="flex flex-col gap-1.5 -mt-1">
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 text-sm text-gray-600 select-none cursor-pointer">
                        <input
                          suppressHydrationWarning
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          className="accent-primary-600"
                        />
                        Remember me
                      </label>
                      <Link href="/forgot-password" className="text-meta text-ink-2 hover:text-ink">
                        Forgot password?
                      </Link>
                    </div>
                    {rememberMe && (
                      <p className="text-xs text-emerald-600 pl-5 animate-fade-in">
                        ✓ You&apos;ll stay logged in for 30 days
                      </p>
                    )}
                  </div>
                  <button suppressHydrationWarning type="submit" disabled={loading} className="btn btn-primary w-full mt-1">
                    {loading ? 'Logging in…' : 'Log in'}
                  </button>
                </form>
              ) : (
                <form onSubmit={otpSent ? handleVerifyEmailOTP : handleRequestEmailOTP} className="flex flex-col gap-4">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-eyebrow uppercase font-semibold text-muted">Email</span>
                    <input suppressHydrationWarning type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com" className="field" pattern="[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$" title="Please enter a valid email address" required disabled={otpSent} />
                  </label>
                  {otpSent && (
                    <label className="flex flex-col gap-1.5">
                      <span className="text-eyebrow uppercase font-semibold text-muted">OTP code</span>
                      <input suppressHydrationWarning value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="••••••" className="field text-center tracking-[0.5em] text-lg font-bold" required maxLength={6} />
                      <OtpTimer onResend={handleRequestEmailOTP} loading={loading} />
                    </label>
                  )}
                  <button suppressHydrationWarning type="submit" disabled={loading} className="btn btn-primary w-full mt-1">
                    {loading ? 'Please wait…' : otpSent ? 'Verify & log in' : 'Send OTP'}
                  </button>
                </form>
              )}
            </div>
          ) : (
            <form onSubmit={otpSent ? handleVerifyOTP : handleRequestOTP} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-eyebrow uppercase font-semibold text-muted">Mobile</span>
                <div className="flex">
                  <span className="grid place-items-center px-3 border border-r-0 border-line rounded-l-sm text-sm text-muted bg-surface-2">+91</span>
                  <input suppressHydrationWarning value={mobile} onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="9876543210" className="field rounded-l-none w-full" required disabled={otpSent} maxLength={10} pattern="[6-9][0-9]{9}" title="Please enter a valid 10-digit mobile number starting with 6-9" />
                </div>
              </label>
              {otpSent && (
                <label className="flex flex-col gap-1.5">
                  <span className="text-eyebrow uppercase font-semibold text-muted">OTP code</span>
                  <input suppressHydrationWarning value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="••••••" className="field text-center tracking-[0.5em] text-lg font-bold" required maxLength={6} />
                  <OtpTimer onResend={handleRequestOTP} loading={loading} />
                </label>
              )}
              <button suppressHydrationWarning type="submit" disabled={loading} className="btn btn-primary w-full mt-1">
                {loading ? 'Please wait…' : otpSent ? 'Verify & log in' : 'Send OTP'}
              </button>
            </form>
          )}

          <p className="text-sm text-ink-2 text-center mt-8">
            New here? <Link href="/register" className="text-ink font-semibold underline">Create account</Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen grid place-items-center"><span className="spinner w-8 h-8" /></div>}>
      <LoginContent />
    </Suspense>
  );
}