'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, KeyRound } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import OtpTimer from '@/components/ui/OtpTimer';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { forgotPassword, resetPassword } = useAuth();

  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleRequest = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    try { await forgotPassword(email); setOtp(''); setSuccess('OTP sent to your email'); setStep(2); }
    catch (err) { setError(err.message || 'Failed to send OTP'); }
    finally { setLoading(false); }
  };

  const handleReset = async (e) => {
    e.preventDefault(); setError('');
    if (newPw !== confirmPw) return setError('Passwords do not match');
    setLoading(true);
    try {
      await resetPassword(email, otp, newPw);
      setSuccess('Password reset. Redirecting to login…');
      setTimeout(() => router.push('/login'), 1800);
    } catch (err) { setError(err.message || 'Reset failed'); }
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <Link href="/" className="flex items-center gap-2 font-display text-2xl font-semibold mb-10 justify-center">
          GroceryHub<span className="w-2 h-2 rounded-full bg-accent -mb-0.5" />
        </Link>

        <h1 className="text-3xl mb-1">{step === 1 ? 'Forgot password?' : 'Reset password'}</h1>
        <p className="text-ink-2 text-sm mb-8">
          {step === 1 ? "Enter your email and we'll send you an OTP." : 'Enter the OTP and your new password.'}
        </p>

        {error && (
          <div className="text-sm text-accent border border-accent/30 bg-accent-wash rounded-sm px-3 py-2 mb-4">{error}</div>
        )}
        {success && (
          <div className="text-sm text-ink border border-line bg-surface-2 rounded-sm px-3 py-2 mb-4">{success}</div>
        )}

        {step === 1 ? (
          <form onSubmit={handleRequest} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-eyebrow uppercase font-semibold text-muted">Email</span>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com" className="field" pattern="[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$" title="Please enter a valid email address" required />
            </label>
            <button type="submit" disabled={loading} className="btn btn-primary w-full">
              {loading ? 'Sending…' : 'Send OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleReset} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-eyebrow uppercase font-semibold text-muted">OTP code</span>
              <input value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="••••••" className="field text-center tracking-[0.5em] text-lg font-bold" required maxLength={6} />
              <OtpTimer onResend={handleRequest} loading={loading} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-eyebrow uppercase font-semibold text-muted">New password</span>
              <input type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)}
                placeholder="Min. 6 characters" className="field" required minLength={6} />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-eyebrow uppercase font-semibold text-muted">Confirm new password</span>
              <input type="password" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)}
                placeholder="Re-enter password" className="field" required />
            </label>
            <button type="submit" disabled={loading} className="btn btn-primary w-full">
              {loading ? 'Resetting…' : 'Reset password'}
            </button>
          </form>
        )}

        <Link href="/login" className="flex items-center justify-center gap-1.5 text-sm text-ink-2 hover:text-ink mt-8">
          <ArrowLeft size={15} /> Back to login
        </Link>
      </div>
    </div>
  );
}