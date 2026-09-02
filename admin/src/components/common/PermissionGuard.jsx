import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { usePermissions } from '../../hooks/usePermissions';

export default function PermissionGuard({ module, action = 'read', fallback = null, children }) {
  const { can, roleName } = usePermissions();
  const navigate = useNavigate();

  const allowed = can(module, action);

  if (allowed) {
    return <>{children}</>;
  }

  if (fallback) {
    return <>{fallback}</>;
  }

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-6">
      <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 grid place-items-center mb-4 text-amber-600 shadow-sm">
        <ShieldAlert size={32} />
      </div>
      <h2 className="text-xl font-bold text-ink tracking-tight mb-2">Access Restricted</h2>
      <p className="text-sm text-muted max-w-md mb-6 leading-relaxed">
        Your role <span className="font-semibold text-ink px-1.5 py-0.5 rounded bg-surface-2">{roleName}</span> does not have <span className="font-semibold text-ink uppercase text-xs">{action}</span> permissions for the <span className="font-semibold text-ink capitalize">{module}</span> module.
      </p>
      <button
        onClick={() => navigate('/')}
        className="btn btn-secondary inline-flex items-center gap-2"
      >
        <ArrowLeft size={16} /> Return to Dashboard
      </button>
    </div>
  );
}
