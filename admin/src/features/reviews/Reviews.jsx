import { useState, useEffect, useCallback } from 'react';
import { Star, Check, X, Trash2, MessageSquare, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, Send, Search, Hash, Clock, TrendingUp, ThumbsUp, ThumbsDown, Filter, BarChart3, Reply, AlertCircle, CheckCircle2, Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import apiClient from '../../lib/apiClient';
import Pagination from '../../components/ui/Pagination';
import { useConfirm } from '../../context/ConfirmContext';



const STATUS_CONFIG = {
  pending: { label: 'Pending', color: '#E79A2B', bg: '#FFF8EB', icon: Clock },
  approved: { label: 'Approved', color: '#22A06B', bg: '#E9F8F1', icon: CheckCircle2 },
  rejected: { label: 'Rejected', color: '#D94C3D', bg: '#FDECEA', icon: AlertCircle },
};

// ── Time ago helper ──
const timeAgo = (date) => {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

export default function Reviews() {
  const confirm = useConfirm();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [replyingId, setReplyingId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [meta, setMeta] = useState(null);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    avgRating: '0.0',
    approvedPercent: 0,
  });

  // Debounced search typing
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== search) {
        setSearch(searchInput);
        setPage(1);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, search]);

  const fetchReviews = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit };
      if (statusFilter) params.status = statusFilter;
      if (search.trim()) params.search = search.trim();
      const res = await apiClient.get('/reviews/admin/all', params);
      setReviews(res.data || []);
      setMeta(res.meta || null);
      if (res.meta?.stats) {
        setStats(res.meta.stats);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load reviews');
    } finally {
      setLoading(false);
    }
  }, [page, limit, statusFilter, search]);

  useEffect(() => { fetchReviews(); }, [fetchReviews]);

  const updateStatus = async (id, status) => {
    try {
      const res = await apiClient.patch(`/reviews/${id}/status`, { status });
      setReviews(prev => prev.map(r => (r.id || r._id) === id ? { ...r, status: res.data.status } : r));
      fetchReviews();
      toast.success(`Review ${status}`);
    } catch (err) { toast.error(err.message || 'Failed to update status'); }
  };

  const deleteReview = async (id) => {
    const ok = await confirm({
      title: 'Delete Review',
      message: 'Are you sure you want to permanently delete this review? This cannot be undone.',
      confirmText: 'Delete Review',
      confirmStyle: 'btn-danger',
    });
    if (!ok) return;
    try {
      await apiClient.delete(`/reviews/${id}`);
      fetchReviews();
      toast.success('Review deleted');
    } catch (err) { toast.error(err.message || 'Failed to delete'); }
  };

  const submitReply = async (id) => {
    if (!replyText.trim()) return;
    try {
      const res = await apiClient.patch(`/reviews/${id}/status`, {
        status: reviews.find(r => (r.id || r._id) === id)?.status || 'approved',
        adminReply: replyText,
      });
      setReviews(prev => prev.map(r => (r.id || r._id) === id ? res.data : r));
      setReplyingId(null);
      setReplyText('');
      toast.success('Reply posted');
    } catch (err) { toast.error(err.message || 'Failed to post reply'); }
  };

  // ── Stars component ──
  const Stars = ({ n, size = 14 }) => (
    <span className="inline-flex gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <Star key={i} size={size} className="transition-colors" style={{ color: i <= n ? '#E79A2B' : 'var(--line-strong)' }} fill={i <= n ? '#E79A2B' : 'none'} />
      ))}
    </span>
  );

  // Filtered reviews (already filtered and paginated on server)
  const filtered = reviews;

  // ── Status counts for tabs ──
  const statusCounts = {
    '': stats.total,
    pending: stats.pending,
    approved: stats.approved,
    rejected: stats.rejected,
  };

  return (
    <div className="animate-fade-in">
      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl grid place-items-center" style={{ background: '#FFF8EB', color: '#E79A2B' }}>
            <Star size={22} fill="#E79A2B" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-ink tracking-tight">Reviews</h1>
            <p className="text-sm text-muted mt-0.5">Moderate and respond to customer reviews</p>
          </div>
        </div>
      </div>

      {/* ── Stats Bar ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Total Reviews', value: stats.total, icon: Hash, color: 'var(--ink)', bg: 'var(--surface-2)' },
          { label: 'Pending', value: stats.pending, icon: Clock, color: '#E79A2B', bg: '#FFF8EB' },
          {
            label: 'Avg Rating', icon: Star, color: '#E79A2B', bg: '#FFF8EB',
            custom: (
              <div className="flex items-center gap-1.5">
                <span className="text-lg font-bold text-ink leading-tight tnum">{stats.avgRating}</span>
                <Stars n={Math.round(Number(stats.avgRating))} size={11} />
              </div>
            ),
          },
          { label: 'Approved', value: `${stats.approvedPercent}%`, icon: ThumbsUp, color: 'var(--ok)', bg: '#E9F8F1' },
        ].map((s, i) => (
          <div key={i} className="bg-paper border border-line rounded-xl p-4 flex items-center gap-3" style={{ animation: `riseIn 0.3s ease ${i * 60}ms both` }}>
            <div className="w-9 h-9 rounded-lg grid place-items-center shrink-0" style={{ background: s.bg, color: s.color }}>
              <s.icon size={17} fill={s.icon === Star ? s.color : 'none'} />
            </div>
            <div>
              {s.custom || <div className="text-lg font-bold text-ink leading-tight tnum">{s.value}</div>}
              <div className="text-[11px] text-muted font-medium">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Filter Tabs + Search ── */}
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <div className="flex items-center gap-1">
          {[
            { key: '', label: 'All' },
            { key: 'pending', label: 'Pending' },
            { key: 'approved', label: 'Approved' },
            { key: 'rejected', label: 'Rejected' },
          ].map(tab => {
            const isActive = statusFilter === tab.key;
            const conf = tab.key ? STATUS_CONFIG[tab.key] : null;
            return (
              <button
                key={tab.key}
                onClick={() => { setStatusFilter(tab.key); setPage(1); }}
                className="px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5"
                style={{
                  background: isActive ? (conf?.bg || 'var(--accent)') : 'var(--paper)',
                  color: isActive ? (conf?.color || 'var(--paper)') : 'var(--muted)',
                  border: `1px solid ${isActive ? (conf?.color || 'var(--accent)') : 'var(--line)'}`,
                }}
              >
                {tab.label}
                <span className="text-[10px] opacity-70 tnum">({statusCounts[tab.key]})</span>
              </button>
            );
          })}
        </div>
        <div className="flex-1" />
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
          <input
            type="text"
            placeholder="Search reviews…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="form-input pl-8 pr-8 w-56 text-sm"
          />
          {searchInput && (
            <button
              onClick={() => { setSearchInput(''); setSearch(''); setPage(1); }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-ink transition-colors"
              title="Clear search"
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* ── Review Cards ── */}
      {loading ? (
        <div className="space-y-3">
          {[1,2,3].map(i => (
            <div key={i} className="bg-paper border border-line rounded-xl p-5 animate-pulse">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-surface-3" />
                <div>
                  <div className="h-4 bg-surface-3 rounded w-32 mb-1.5" />
                  <div className="h-3 bg-surface-2 rounded w-20" />
                </div>
              </div>
              <div className="h-4 bg-surface-2 rounded w-full mb-2" />
              <div className="h-4 bg-surface-2 rounded w-2/3" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-paper border border-line rounded-xl p-12 text-center">
          <div className="w-14 h-14 rounded-xl grid place-items-center mx-auto mb-4" style={{ background: 'var(--surface-2)', color: 'var(--muted)' }}>
            <MessageSquare size={28} />
          </div>
          <h3 className="text-base font-bold text-ink mb-1">{search || statusFilter ? 'No matching reviews' : 'No reviews yet'}</h3>
          <p className="text-sm text-muted">Reviews from customers will appear here</p>
        </div>
      ) : (
        <>
          <div className="card !p-0 overflow-hidden flex flex-col bg-transparent shadow-none border-none">
            <div className="overflow-auto max-h-[calc(100vh-280px)] custom-scrollbar pb-4 pr-2">
              <div className="space-y-3">
                {filtered.map((r, i) => {
                  const statusConf = STATUS_CONFIG[r.status] || STATUS_CONFIG.pending;
            const StatusIcon = statusConf.icon;
            const isExpanded = expandedId === (r.id || r._id);
            const isReplying = replyingId === (r.id || r._id);
            const ratingColor = r.rating >= 4 ? 'var(--ok)' : r.rating >= 3 ? '#E79A2B' : 'var(--bad)';

            return (
              <div
                key={(r.id || r._id)}
                className="bg-paper border border-line rounded-xl overflow-hidden transition-all duration-200 hover:border-line-strong"
                style={{ animation: `riseIn 0.25s ease ${i * 40}ms both` }}
              >
                <div className="p-5">
                  {/* Top: User + Rating + Status + Actions */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      {/* Avatar */}
                      <div
                        className="w-10 h-10 rounded-full grid place-items-center text-sm font-bold shrink-0"
                        style={{ background: `hsl(${r.user?.name?.charCodeAt(0) * 7 % 360}, 40%, 90%)`, color: `hsl(${r.user?.name?.charCodeAt(0) * 7 % 360}, 50%, 35%)` }}
                      >
                        {r.user?.name?.[0]?.toUpperCase() || 'U'}
                      </div>
                      <div className="flex-1 min-w-0">
                        {/* Name + Time + Status */}
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className="text-sm font-bold text-ink">{r.user?.name || 'Anonymous'}</span>
                          <span className="text-[11px] text-muted">{timeAgo(r.createdAt)}</span>
                          <span
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold"
                            style={{ background: statusConf.bg, color: statusConf.color }}
                          >
                            <StatusIcon size={10} /> {statusConf.label}
                          </span>
                        </div>

                        {/* Rating + Product */}
                        <div className="flex items-center gap-2 mb-2">
                          <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md" style={{ background: ratingColor + '15', color: ratingColor }}>
                            <Star size={12} fill="currentColor" />
                            <span className="text-xs font-bold">{r.rating}.0</span>
                          </div>
                          <Stars n={r.rating} size={12} />
                          <span className="text-[11px] text-muted">on</span>
                          <span className="text-[11px] font-semibold text-ink px-1.5 py-0.5 rounded bg-surface-2">{r.product?.name || '—'}</span>
                        </div>

                        {/* Title + Comment */}
                        {r.title && <h4 className="text-sm font-bold text-ink mb-0.5">{r.title}</h4>}
                        <p className={`text-sm text-ink-2 leading-relaxed ${!isExpanded ? 'line-clamp-2' : ''}`}>
                          {r.comment}
                        </p>

                        {/* Expand toggle */}
                        {r.comment?.length > 120 && (
                          <button
                            onClick={() => setExpandedId(isExpanded ? null : (r.id || r._id))}
                            className="text-[11px] font-semibold mt-1 flex items-center gap-0.5 transition-colors"
                            style={{ color: 'var(--accent)' }}
                          >
                            {isExpanded ? <><ChevronUp size={12} /> Show less</> : <><ChevronDown size={12} /> Read more</>}
                          </button>
                        )}

                        {/* Existing reply */}
                        {r.reply && (
                          <div className="mt-3 p-3 rounded-lg border" style={{ background: 'var(--surface-2)', borderColor: 'var(--line)' }}>
                            <div className="flex items-center gap-1.5 mb-1">
                              <Reply size={11} style={{ color: 'var(--accent)' }} />
                              <span className="text-[10px] font-bold" style={{ color: 'var(--accent)' }}>Store Reply</span>
                              <span className="text-[10px] text-muted">• {timeAgo(r.reply.repliedAt)}</span>
                            </div>
                            <p className="text-xs text-ink-2 leading-relaxed">{r.reply.text}</p>
                          </div>
                        )}

                        {/* Reply composer */}
                        {isReplying && (
                          <div className="mt-3 flex gap-2">
                            <input
                              type="text"
                              value={replyText}
                              onChange={(e) => setReplyText(e.target.value)}
                              onKeyDown={(e) => { if (e.key === 'Enter') submitReply((r.id || r._id)); if (e.key === 'Escape') { setReplyingId(null); setReplyText(''); } }}
                              className="form-input flex-1 text-sm"
                              placeholder="Write a reply…"
                              autoFocus
                            />
                            <button
                              onClick={() => submitReply((r.id || r._id))}
                              className="btn btn-primary btn-sm shrink-0"
                              disabled={!replyText.trim()}
                            >
                              <Send size={13} /> Send
                            </button>
                            <button
                              onClick={() => { setReplyingId(null); setReplyText(''); }}
                              className="btn btn-secondary btn-sm shrink-0"
                            >
                              <X size={13} />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center gap-1 shrink-0">
                      {/* Reply button */}
                      {!r.reply && !isReplying && (
                        <button
                          onClick={() => { setReplyingId((r.id || r._id)); setReplyText(''); }}
                          className="w-8 h-8 grid place-items-center rounded-lg hover:bg-surface-2 transition-colors text-muted hover:text-accent"
                          title="Reply"
                        >
                          <Reply size={14} />
                        </button>
                      )}

                      {/* Approve */}
                      {(r.status === 'pending' || r.status === 'rejected') && (
                        <button
                          onClick={() => updateStatus((r.id || r._id), 'approved')}
                          className="w-8 h-8 grid place-items-center rounded-lg transition-colors hover:text-ok"
                          style={{ color: 'var(--muted)' }}
                          title="Approve"
                        >
                          <Check size={15} />
                        </button>
                      )}

                      {/* Reject */}
                      {r.status === 'pending' && (
                        <button
                          onClick={() => updateStatus((r.id || r._id), 'rejected')}
                          className="w-8 h-8 grid place-items-center rounded-lg transition-colors hover:text-bad"
                          style={{ color: 'var(--muted)' }}
                          title="Reject"
                        >
                          <X size={15} />
                        </button>
                      )}

                      {/* Delete */}
                      <button
                        onClick={() => deleteReview((r.id || r._id))}
                        className="w-8 h-8 grid place-items-center rounded-lg hover:bg-surface-2 transition-colors text-muted hover:text-bad"
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>

    <Pagination 
      page={page} 
      setPage={setPage} 
      limit={limit} 
      setLimit={setLimit} 
      totalPages={meta?.totalPages || 1} 
      totalItems={meta?.totalItems ?? meta?.total ?? reviews.length} 
    />
    </>
  )}
</div>
  );
}