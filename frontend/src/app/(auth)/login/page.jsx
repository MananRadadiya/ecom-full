

'use client';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, Truck, Zap, ShieldCheck, BadgeCheck, ArrowLeft } from 'lucide-react';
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
      <div className="hidden lg:flex flex-col justify-between bg-ink text-paper p-10 xl:p-14 relative overflow-hidden">
        {/* Subtle warm ambient radial light behind brand panel */}
        <div 
          className="absolute top-0 right-0 w-[500px] h-[500px] rounded-full pointer-events-none opacity-20 blur-3xl"
          style={{ background: 'radial-gradient(circle, #F97316 0%, transparent 70%)' }}
          aria-hidden="true"
        />

        <Link href="/" className="flex items-center gap-2 font-display text-2xl font-semibold relative z-10">
          GroceryHub<span className="w-2 h-2 rounded-full bg-accent -mb-0.5" />
        </Link>

        <div className="relative z-10 max-w-[430px]">
          <h2 className="text-paper text-[clamp(2.5rem,3.6vw,3.8rem)] leading-[1.08] font-display font-bold tracking-tight">
            Fresh,<br />
            <span className="relative inline-block text-[#FC7531]">
              without
              {/* Playful orange smile swoosh curve underline */}
              <svg
                viewBox="0 0 160 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="absolute -bottom-1 left-0 w-full h-[11px] pointer-events-none"
              >
                <path
                  d="M 4 6 C 50 14, 110 14, 156 4 C 120 11, 60 12, 4 6 Z"
                  fill="#FC7531"
                  opacity="0.95"
                />
              </svg>
            </span><br />
            the wait.
          </h2>
          <p className="text-[#D6D3D1] mt-5 max-w-[34ch] text-sm sm:text-[15px] leading-relaxed">
            Shop 10,000+ products with same-day delivery across the city.
          </p>

          <div className="flex flex-col gap-4 mt-8">
            {[
              { icon: Truck, t: 'Free delivery over ₹499' },
              { icon: Zap, t: 'Delivered in 2 to 4 hours' },
              { icon: ShieldCheck, t: 'Fresh, quality guaranteed' },
            ].map(({ icon: Icon, t }) => (
              <div key={t} className="flex items-center gap-3.5 text-sm text-paper/90 font-medium">
                <div className="w-9 h-9 rounded-full bg-[#29221C] border border-[#3D332A] flex items-center justify-center shrink-0 text-[#FC7531] shadow-sm">
                  <Icon size={17} strokeWidth={1.8} />
                </div>
                <span>{t}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Clean minimal layered waves matching reference image */}
        <div className="absolute left-0 right-0 bottom-0 w-full h-[160px] xl:h-[200px] 2xl:h-[230px] pointer-events-none select-none z-[1] leading-none" aria-hidden="true">
          <svg
            viewBox="0 0 1000 280"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            preserveAspectRatio="none"
            className="w-full h-full block"
          >
            <defs>
              {/* Back wave gradient — warm muted terracotta */}
              <linearGradient id="refWaveBack" x1="0" y1="180" x2="1000" y2="280" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#DF651E" />
                <stop offset="100%" stopColor="#C85210" />
              </linearGradient>
              {/* Front wave gradient — warm golden-orange to vibrant orange */}
              <linearGradient id="refWaveFront" x1="0" y1="200" x2="1000" y2="280" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FE9844" />
                <stop offset="60%" stopColor="#FD8234" />
                <stop offset="100%" stopColor="#FD752B" />
              </linearGradient>
            </defs>

            {/* Back Wave */}
            <path
              d="M 0 210 C 220 230, 480 200, 720 120 C 830 85, 920 50, 1000 65 L 1000 280 L 0 280 Z"
              fill="url(#refWaveBack)"
            />

            {/* Front Wave */}
            <path
              d="M 0 240 C 200 250, 440 235, 680 160 C 800 120, 910 95, 1000 115 L 1000 280 L 0 280 Z"
              fill="url(#refWaveFront)"
            />

            {/* Cute green sprout plant on the hill beside boy's foot */}
            <g transform="translate(865, 108)">
              {/* Stem */}
              <path d="M 0 25 Q 3 12 5 0" stroke="#1F1812" strokeWidth="2.5" strokeLinecap="round" fill="none" />
              {/* Left leaf */}
              <path d="M 4 8 C -12 0, -17 -10, -13 -20 C -2 -16, 2 -4, 4 8 Z" fill="#4B9B48" stroke="#1F1812" strokeWidth="2" strokeLinejoin="round" />
              {/* Right leaf */}
              <path d="M 4 6 C 18 0, 25 -8, 21 -18 C 10 -16, 4 -4, 4 6 Z" fill="#58AC54" stroke="#1F1812" strokeWidth="2" strokeLinejoin="round" />
              {/* Orange accent dashes */}
              <path d="M 25 -18 L 32 -22" stroke="#FD752B" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M 27 -10 L 35 -12" stroke="#FD752B" strokeWidth="2.5" strokeLinecap="round" />
            </g>
          </svg>
        </div>

        {/* Minimal clean mascot boy standing on the wave hill */}
        <div className="flex flex-col items-center select-none pointer-events-none absolute right-8 xl:right-12 2xl:right-16 bottom-3 xl:bottom-4 2xl:bottom-5 z-10" aria-hidden="true">
          <img
            src="/images/notion-peekers/login-mascot-clean.png"
            alt="GroceryHub Mascot"
            width={260}
            height={390}
            className="w-[190px] xl:w-[220px] 2xl:w-[248px] h-auto block align-bottom drop-shadow-[0_10px_24px_rgba(0,0,0,0.4)] animate-login-mascot-idle [transform-origin:50%_100%] motion-reduce:animate-none"
            loading="eager"
          />
        </div>

        <span className="text-meta text-[#A8A29E] font-medium relative z-10">© {new Date().getFullYear()} GroceryHub</span>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center p-6 sm:p-12 relative min-h-screen overflow-hidden">
        {/* Back to home button */}
        <Link
          href="/"
          className="absolute top-6 left-6 sm:top-8 sm:left-8 inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink transition-colors group z-20"
        >
          <ArrowLeft size={16} className="transition-transform group-hover:-translate-x-1" />
          <span>Back to home</span>
        </Link>

        {/* Organic peach-orange corner backdrop matching user design reference */}
        <div className="absolute top-0 right-0 pointer-events-none select-none z-[4] leading-none" aria-hidden="true">
          <svg
            viewBox="0 0 460 360"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-[140px] sm:w-[190px] md:w-[250px] lg:w-[320px] xl:w-[410px] 2xl:w-[470px] h-auto block [transform-origin:100%_0%]"
          >
            <defs>
              <linearGradient id="peachCurveGrad" x1="100" y1="0" x2="380" y2="340" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFF2E8" />
                <stop offset="50%" stopColor="#FED7AA" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#FDBA74" stopOpacity="0.88" />
              </linearGradient>
              <linearGradient id="peachCurveAura" x1="20" y1="0" x2="420" y2="360" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFF8F2" />
                <stop offset="100%" stopColor="#FFEDD5" stopOpacity="0.55" />
              </linearGradient>
              <filter id="peachSoftGlow" x="-10%" y="-10%" width="120%" height="120%" filterUnits="userSpaceOnUse">
                <feDropShadow dx="0" dy="12" stdDeviation="24" floodColor="#EA580C" floodOpacity="0.08" />
              </filter>
            </defs>

            {/* Back soft aura layer */}
            <path
              d="M 15 0 L 460 0 L 460 295 C 430 340, 365 365, 305 345 C 240 320, 195 270, 130 288 C 65 305, 28 190, 15 0 Z"
              fill="url(#peachCurveAura)"
            />

            {/* Main organic curved peach-orange shape */}
            <g filter="url(#peachSoftGlow)">
              <path
                d="M 60 0 L 460 0 L 460 265 C 430 318, 368 340, 315 318 C 255 290, 215 240, 155 255 C 95 270, 72 150, 60 0 Z"
                fill="url(#peachCurveGrad)"
              />
            </g>

            {/* Playful dashed contour loop echoing reference doodle */}
            <path
              d="M 85 0 C 95 125, 115 230, 165 240 C 225 250, 260 295, 325 320 C 375 338, 420 305, 460 250"
              stroke="#EA580C"
              strokeWidth="2"
              strokeDasharray="4.5 5"
              strokeLinecap="round"
              opacity="0.32"
            />
          </svg>

          {/* Paper airplane doodle flying across the peach backdrop */}
          <div className="absolute top-5 left-5 md:top-6 md:left-7 xl:top-9 xl:left-11 z-[6] pointer-events-none select-none animate-login-plane-float hidden sm:block">
            <img
              src="/images/paper-plane-doodle.png"
              alt="Paper airplane doodle"
              width={125}
              height={75}
              className="w-[75px] md:w-[95px] lg:w-[115px] xl:w-[135px] h-auto block drop-shadow-[0_4px_14px_rgba(33,30,27,0.08)]"
              loading="eager"
            />
          </div>
        </div>

        {/* Cute girl swinging from top-right corner */}
        <div className="absolute top-0 right-1 sm:right-2.5 md:right-4 lg:right-5 2xl:right-7 pointer-events-none select-none z-10 [transform-origin:50%_0%] animate-login-swing-sway motion-reduce:animate-none" aria-hidden="true">
          <img
            src="/images/notion-peekers/login-girl-swing.png"
            alt="Girl swinging"
            width={200}
            height={264}
            className="w-[88px] sm:w-[108px] md:w-[130px] lg:w-[165px] xl:w-[195px] 2xl:w-[215px] h-auto block drop-shadow-[0_6px_16px_rgba(33,30,27,0.1)] sm:drop-shadow-[0_8px_18px_rgba(33,30,27,0.11)] md:drop-shadow-[0_10px_22px_rgba(33,30,27,0.12)]"
            loading="eager"
          />
        </div>

        {/* Organic peach-orange bottom-right corner backdrop matching user reference */}
        <div className="absolute bottom-0 right-0 pointer-events-none select-none z-[4] leading-none" aria-hidden="true">
          <svg
            viewBox="0 0 420 320"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-[140px] sm:w-[185px] md:w-[240px] lg:w-[290px] xl:w-[340px] 2xl:w-[390px] h-auto block [transform-origin:100%_100%]"
          >
            <defs>
              <linearGradient id="bottomPeachGrad" x1="420" y1="320" x2="100" y2="80" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FDBA74" stopOpacity="0.88" />
                <stop offset="45%" stopColor="#FED7AA" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#FFF2E8" />
              </linearGradient>
              <linearGradient id="bottomPeachAura" x1="420" y1="320" x2="30" y2="40" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FFEDD5" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#FFF8F2" stopOpacity="0" />
              </linearGradient>
              <filter id="bottomPeachSoftGlow" x="-10%" y="-10%" width="120%" height="120%" filterUnits="userSpaceOnUse">
                <feDropShadow dx="-6" dy="-10" stdDeviation="22" floodColor="#EA580C" floodOpacity="0.08" />
              </filter>
            </defs>

            {/* Back soft aura layer */}
            <path
              d="M 420 50 C 340 45, 250 90, 160 155 C 95 205, 55 255, 35 320 L 420 320 Z"
              fill="url(#bottomPeachAura)"
            />

            {/* Main organic curved peach-orange shape */}
            <g filter="url(#bottomPeachSoftGlow)">
              <path
                d="M 420 85 C 350 80, 265 115, 195 175 C 130 230, 95 270, 80 320 L 420 320 Z"
                fill="url(#bottomPeachGrad)"
              />
            </g>
          </svg>
        </div>

        {/* Fresh Choices wooden signpost planted in bottom-right corner */}
        <div className="absolute bottom-2 right-2 sm:bottom-2.5 sm:right-3 md:bottom-3.5 md:right-5 lg:bottom-4 lg:right-6 xl:bottom-[1.1rem] xl:right-8 2xl:bottom-5 2xl:right-10 z-[8] pointer-events-none select-none [transform-origin:50%_100%]" aria-hidden="true">
          <img
            src="/images/notion-peekers/login-signpost.png"
            alt="Fresh Choices Brighter Tomorrows"
            width={152}
            height={225}
            className="w-[80px] sm:w-[96px] md:w-[112px] lg:w-[125px] xl:w-[136px] 2xl:w-[152px] h-auto block drop-shadow-[0_6px_16px_rgba(33,30,27,0.08)] sm:drop-shadow-[0_8px_18px_rgba(33,30,27,0.09)] md:drop-shadow-[0_10px_20px_rgba(33,30,27,0.1)] animate-login-signpost-idle [transform-origin:50%_100%] motion-reduce:animate-none"
            loading="eager"
          />
        </div>

        <div className="w-full max-w-sm relative z-10">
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