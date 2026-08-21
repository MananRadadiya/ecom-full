import { useEffect, useState } from 'react';

export default function OtpTimer({ onResend, loading }) {
  const [resendSeconds, setResendSeconds] = useState(60);
  const [expirySeconds, setExpirySeconds] = useState(600); // 10 minutes

  useEffect(() => {
    const interval = setInterval(() => {
      setResendSeconds((s) => (s > 0 ? s - 1 : 0));
      setExpirySeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleResend = async () => {
    if (loading) return;
    try {
      await onResend();
      setResendSeconds(60);
      setExpirySeconds(600);
    } catch (err) {
      // Error handled by parent
    }
  };

  const formatTime = (totalSeconds) => {
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex items-center justify-between text-sm mt-2 mb-1">
      <div className="text-ink-2">
        {expirySeconds > 0 ? (
          <span>Expires in <span className="font-mono font-medium text-ink">{formatTime(expirySeconds)}</span></span>
        ) : (
          <span className="text-accent font-medium">OTP Expired</span>
        )}
      </div>
      
      <button 
        type="button" 
        onClick={handleResend}
        disabled={resendSeconds > 0 || loading}
        className={`font-medium transition-colors ${resendSeconds > 0 || loading ? 'text-muted cursor-not-allowed' : 'text-ink hover:underline'}`}
      >
        {resendSeconds > 0 ? `Resend in ${resendSeconds}s` : 'Resend Code'}
      </button>
    </div>
  );
}
