import { useState, useEffect, useCallback } from 'react';
import {
  History, Plus, RefreshCw, Pencil, Trash2, Download, ChevronDown, ChevronRight,
  Filter, Search, Calendar, User, Layers,
} from 'lucide-react';
import { auditService } from '../../lib/roleService';
import toast from 'react-hot-toast';
import { DatePicker } from '../../components/ui/date-picker';

const ACTION_CONFIG = {
  create: { label: 'Create', icon: Plus, bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500' },
  update: { label: 'Update', icon: Pencil, bg: 'bg-blue-50', text: 'text-blue-700', dot: 'bg-blue-500' },
  delete: { label: 'Delete', icon: Trash2, bg: 'bg-red-50', text: 'text-red-700', dot: 'bg-red-500' },
};

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function DiffBlock({ label, data }) {
  if (!data) return <span className="text-xs text-muted italic">—</span>;
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-muted font-semibold mb-1">{label}</div>
      <pre className="text-xs font-mono p-2.5 rounded-lg bg-surface-2 border border-line overflow-x-auto whitespace-pre-wrap text-ink-2 max-h-40">
        {JSON.stringify(data, null, 2)}
      </pre>
    </div>
  );
}

function downloadAuditCSV(logs) {
  const headers = ['Time', 'Actor', 'Action', 'Module', 'Target', 'Description', 'IP'];
  const rows = logs.map((l) => [
    new Date(l.createdAt).toISOString(),
    l.actorName || l.actor?.name || 'System',
    l.action,
    l.module,
    l.targetId || '',
    l.description || '',
    l.ip || '',
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.map((c) => JSON.stringify(c)).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'audit-log.csv'; a.click();
  toast.success('Audit log exported');
}

export default function AuditLog() {
  const [logs, setLogs] = useState([]);
  const [meta, setMeta] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState(null);

  const [moduleFilter, setModuleFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [actorFilter, setActorFilter] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const res = await auditService.logs({
        page, limit: 25,
        module: moduleFilter || undefined,
        action: actionFilter || undefined,
        actor: actorFilter || undefined,
        from: from || undefined,
        to: to || undefined,
      });
      setLogs(res.data || []);
      setMeta(res.meta || {});
    } catch (err) { setError(err.message); toast.error(err.message); }
    finally { setLoading(false); }
  }, [page, moduleFilter, actionFilter, actorFilter, from, to]);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink tracking-tight flex items-center gap-2">
            <History size={24} className="text-muted" /> Audit Log
          </h1>
          <p className="text-sm text-muted mt-0.5">Read-only trail of admin write actions.</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => downloadAuditCSV(logs)} disabled={!logs.length} className="btn btn-secondary btn-sm gap-1.5">
            <Download size={14} /> Export CSV
          </button>
          <button onClick={() => { setPage(1); load(); }} className="btn btn-secondary btn-sm gap-1.5">
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card !p-4">
        <div className="flex items-center gap-2 mb-3 text-xs font-semibold uppercase tracking-wider text-muted">
          <Filter size={13} /> Filters
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="form-label mb-1 block">Module</label>
            <div className="relative">
              <Layers size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input value={moduleFilter} onChange={(e) => { setModuleFilter(e.target.value); setPage(1); }}
                className="form-input w-40 pl-8" placeholder="e.g. products" />
            </div>
          </div>
          <div>
            <label className="form-label mb-1 block">Action</label>
            <select value={actionFilter} onChange={(e) => { setActionFilter(e.target.value); setPage(1); }} className="form-input w-auto">
              <option value="">All</option>
              <option value="create">Create</option>
              <option value="update">Update</option>
              <option value="delete">Delete</option>
            </select>
          </div>
          <div>
            <label className="form-label mb-1 block">Actor</label>
            <div className="relative">
              <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input value={actorFilter} onChange={(e) => setActorFilter(e.target.value)}
                className="form-input w-48 pl-8 text-sm" placeholder="Name or user ID" />
            </div>
          </div>
          <div>
            <label className="form-label mb-1 block">Date Range</label>
            <div className="flex items-center gap-2">
              <DatePicker value={from} onChange={(e) => setFrom(e.target.value)} className="w-36" />
              <span className="text-muted text-sm">to</span>
              <DatePicker value={to} onChange={(e) => setTo(e.target.value)} className="w-36" />
            </div>
          </div>
          <button onClick={() => { setPage(1); load(); }} className="btn btn-primary btn-sm">Apply</button>
          {(moduleFilter || actionFilter || actorFilter || from || to) && (
            <button onClick={() => { setModuleFilter(''); setActionFilter(''); setActorFilter(''); setFrom(''); setTo(''); setPage(1); }}
              className="btn btn-secondary btn-sm text-red-500">Clear</button>
          )}
        </div>
      </div>

      {/* Log entries */}
      <div className="card !p-0 overflow-hidden">
        {loading ? (
          <div className="space-y-0">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="flex items-center gap-4 px-5 py-4 border-b border-line animate-pulse">
                <div className="w-9 h-9 rounded-full bg-surface-2 shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-64 bg-surface-2 rounded" />
                  <div className="h-2.5 w-40 bg-surface-2 rounded" />
                </div>
                <div className="h-6 w-16 bg-surface-2 rounded-md" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="p-10 text-center">
            <p className="text-red-500 font-medium">⚠️ {error}</p>
            <button onClick={load} className="btn btn-secondary btn-sm mt-3">Retry</button>
          </div>
        ) : logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <div className="w-14 h-14 rounded-full bg-surface-2 grid place-items-center">
              <History size={24} className="text-line-strong" />
            </div>
            <p className="text-ink font-medium">No audit entries</p>
            <p className="text-muted text-sm">Activity will appear here as admins perform actions.</p>
          </div>
        ) : (
          <div>
            {logs.map((l, idx) => {
              const ac = ACTION_CONFIG[l.action] || ACTION_CONFIG.update;
              const AcIcon = ac.icon;
              const isExpanded = expandedId === (l.id || l._id);
              const hasDiff = l.before || l.after;

              return (
                <div key={(l.id || l._id)}
                  className="border-b border-line last:border-0 transition-colors hover:bg-surface-2/30"
                  style={{ animationDelay: `${idx * 30}ms` }}
                >
                  <button
                    onClick={() => hasDiff && setExpandedId(isExpanded ? null : (l.id || l._id))}
                    className={`w-full flex items-center gap-4 px-5 py-4 text-left ${hasDiff ? 'cursor-pointer' : 'cursor-default'}`}
                  >
                    {/* Actor avatar */}
                    <span className="w-9 h-9 rounded-full bg-surface-3 grid place-items-center text-[12px] font-bold text-ink-2 shrink-0 uppercase">
                      {(l.actorName || l.actor?.name || 'S')[0]}
                    </span>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-ink">{l.actorName || l.actor?.name || 'System'}</span>
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold ${ac.bg} ${ac.text}`}>
                          <AcIcon size={11} />
                          {ac.label}
                        </span>
                        <span className="text-xs text-muted font-medium">{l.module}</span>
                      </div>
                      <p className="text-sm text-ink-2 mt-0.5 truncate">{l.description || `${l.action}d ${l.module} ${l.targetId || ''}`}</p>
                    </div>

                    {/* Meta */}
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right hidden sm:block">
                        <div className="text-xs text-muted" title={new Date(l.createdAt).toLocaleString()}>{timeAgo(l.createdAt)}</div>
                        <div className="text-[10px] text-muted font-mono">{l.ip || ''}</div>
                      </div>
                      {hasDiff && (
                        <span className="text-muted">
                          {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                        </span>
                      )}
                    </div>
                  </button>

                  {/* Expanded diff */}
                  {isExpanded && hasDiff && (
                    <div className="px-5 pb-4 pt-0 ml-[52px] animate-slide-up">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 rounded-xl bg-surface-2 border border-line">
                        <DiffBlock label="Before" data={l.before} />
                        <DiffBlock label="After" data={l.after} />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Pagination */}
      {meta.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="btn btn-secondary btn-sm">← Prev</button>
          <span className="text-muted text-sm tnum">Page {meta.currentPage} of {meta.totalPages}</span>
          <button disabled={page >= meta.totalPages} onClick={() => setPage((p) => p + 1)} className="btn btn-secondary btn-sm">Next →</button>
        </div>
      )}

      {/* Entry count */}
      {!loading && logs.length > 0 && (
        <p className="text-center text-xs text-muted">
          Showing {logs.length} of {meta.totalItems || logs.length} entries
        </p>
      )}
    </div>
  );
}
