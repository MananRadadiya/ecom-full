import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck, Zap, Server } from 'lucide-react';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('admin@groceryhub.com');
  const [password, setPassword] = useState('Admin@1234');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('expired') === 'true') {
      toast.error('Your session has expired. Please log in again.', { duration: 4000 });
      navigate('/login', { replace: true });
    }
  }, [location.search, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      toast.success('Welcome back, Admin!');
      navigate('/');
    } catch (err) {
      setError(err.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Brand panel */}
      <div className="hidden lg:flex flex-col justify-between p-12" style={{ background: 'var(--ink)', color: 'white' }}>
        <div className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          GroceryHub Admin<span className="w-2 h-2 rounded-full -mb-0.5" style={{ background: 'var(--accent)' }} />
        </div>
        <div>
          <h2 className="text-[clamp(2rem,3vw,3rem)] leading-tight font-bold">Control Center.<br />Everything in one place.</h2>
          <p className="mt-4 max-w-[38ch] opacity-70 text-sm">Manage products, orders, and customers with ease.</p>
          <div className="flex flex-col gap-4 mt-10">
            {[
              { icon: ShieldCheck, t: 'Secure Admin Access' },
              { icon: Zap, t: 'Real-time dashboard updates' },
              { icon: Server, t: 'Direct database integration' },
            ].map(({ icon: Icon, t }) => (
              <div key={t} className="flex items-center gap-3 text-sm opacity-90 font-medium">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.1)' }}>
                  <Icon size={16} />
                </div>
                {t}
              </div>
            ))}
          </div>
        </div>
        <span className="text-xs opacity-50 font-medium">© {new Date().getFullYear()} GroceryHub</span>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center p-6 sm:p-12 animate-fade-in" style={{ background: 'var(--bg-page)' }}>
        <div className="w-full max-w-sm">
          <h1 className="text-3xl mb-1 font-bold" style={{ color: 'var(--ink)' }}>Welcome back</h1>
          <p className="text-sm mb-8 font-medium" style={{ color: 'var(--ink-2)' }}>Log in to access the admin dashboard.</p>

          {error && (
            <div className="text-sm border rounded-lg px-3 py-2.5 mb-5 animate-scale-in" style={{ color: 'var(--bad)', borderColor: '#fecaca', background: '#fef2f2' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs uppercase font-bold tracking-wider" style={{ color: 'var(--muted)' }}>Email</span>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com" className="form-input" required />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs uppercase font-bold tracking-wider" style={{ color: 'var(--muted)' }}>Password</span>
              <div className="relative">
                <input type={showPw ? 'text' : 'password'} value={password}
                  onChange={(e) => setPassword(e.target.value)} placeholder="Your password"
                  className="form-input pr-11 w-full" required />
                <button type="button" onClick={() => setShowPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 hover:opacity-80 transition-opacity" style={{ color: 'var(--muted)' }}>
                  {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>
            <button type="submit" disabled={loading} className="btn btn-primary w-full mt-3 py-2.5 shadow-md hover:shadow-lg transition-all font-semibold">
              {loading ? 'Logging in…' : 'Log in'}
            </button>
          </form>

          <p className="text-xs text-center mt-10 font-medium opacity-60" style={{ color: 'var(--ink-2)' }}>
            Default credentials: admin@groceryhub.com / Admin@1234
          </p>
        </div>
      </div>
    </div>
  );
}
