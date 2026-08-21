import { useState, useEffect } from 'react';
import { useConfirm } from '../../context/ConfirmContext';
import { roleService } from '../../lib/roleService';
import {
  Shield, Plus, Pencil, Trash2, Crown, Users, Warehouse, Headphones,
  CheckSquare, Square, ChevronDown, ChevronRight, X,
} from 'lucide-react';
import toast from 'react-hot-toast';

const ROLE_ICONS = {
  'Super Admin': Crown,
  'Store Manager': Users,
  'Warehouse Staff': Warehouse,
  'Customer Support': Headphones,
};

const ROLE_COLORS = {
  'Super Admin': { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  'Store Manager': { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  'Warehouse Staff': { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  'Customer Support': { bg: 'bg-violet-50', text: 'text-violet-700', border: 'border-violet-200' },
};

const defaultColors = { bg: 'bg-surface-2', text: 'text-ink-2', border: 'border-line' };

export default function Roles() {
  const confirm = useConfirm();
  const [roles, setRoles] = useState([]);
  const [matrix, setMatrix] = useState({ modules: [], actions: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editor, setEditor] = useState(null);

  const load = async () => {
    setLoading(true); setError('');
    try {
      const [r, m] = await Promise.all([roleService.list(), roleService.matrix()]);
      setRoles(r.data || []);
      setMatrix(m.data || { modules: [], actions: [] });
    } catch (err) { setError(err.message); toast.error(err.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const toPermMap = (permissions = []) => {
    const map = {};
    permissions.forEach((p) => { map[p.module] = new Set(p.actions); });
    return map;
  };

  const openCreate = () => setEditor({ mode: 'create', data: { name: '', description: '' }, perms: {} });
  const openEdit = (role) => setEditor({ mode: 'edit', data: role, perms: toPermMap(role.permissions) });

  const togglePerm = (module, action) => {
    setEditor((ed) => {
      const perms = { ...ed.perms };
      const set = new Set(perms[module] || []);
      if (set.has(action)) set.delete(action); else set.add(action);
      perms[module] = set;
      return { ...ed, perms };
    });
  };

  const toggleAllModule = (module) => {
    setEditor((ed) => {
      const perms = { ...ed.perms };
      const set = new Set(perms[module] || []);
      const allChecked = matrix.actions.every((a) => set.has(a));
      perms[module] = allChecked ? new Set() : new Set(matrix.actions);
      return { ...ed, perms };
    });
  };

  const toggleAllAction = (action) => {
    setEditor((ed) => {
      const perms = { ...ed.perms };
      const allChecked = matrix.modules.every((m) => (perms[m] || new Set()).has(action));
      matrix.modules.forEach((m) => {
        const set = new Set(perms[m] || []);
        if (allChecked) set.delete(action); else set.add(action);
        perms[m] = set;
      });
      return { ...ed, perms };
    });
  };

  const save = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const permissions = Object.entries(editor.perms)
      .map(([module, set]) => ({ module, actions: Array.from(set) }))
      .filter((p) => p.actions.length);

    const body = { name: fd.get('name'), description: fd.get('description'), permissions };
    try {
      if (editor.mode === 'edit') { await roleService.update((editor.data.id || editor.data._id), body); toast.success('Role updated'); }
      else { await roleService.create(body); toast.success('Role created'); }
      setEditor(null); load();
    } catch (err) { toast.error(err.message || 'Save failed'); }
  };

  const remove = async (role) => {
    if (role.isSystem) return toast.error('System roles cannot be deleted');
    if (!(await confirm({ title: 'Delete Role', message: `Are you sure you want to delete "${role.name}"? This cannot be undone.` }))) return;
    try { await roleService.remove((role.id || role._id)); toast.success('Role deleted'); load(); }
    catch (err) { toast.error(err.message); }
  };

  const countPerms = (role) => {
    if (role.isSuperAdmin) return 'Full access';
    const total = (role.permissions || []).reduce((s, p) => s + p.actions.length, 0);
    return `${total} permission${total !== 1 ? 's' : ''}`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink tracking-tight flex items-center gap-2">
            <Shield size={24} className="text-muted" /> Roles & Permissions
          </h1>
          <p className="text-sm text-muted mt-0.5">Grant admins granular module × action access.</p>
        </div>
        <button onClick={openCreate} className="btn btn-primary gap-1.5">
          <Plus size={16} /> Add Role
        </button>
      </div>

      {/* Role Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card h-44 animate-pulse">
              <div className="w-12 h-12 rounded-xl bg-surface-2 mb-3" />
              <div className="h-4 w-24 bg-surface-2 rounded mb-2" />
              <div className="h-3 w-full bg-surface-2 rounded" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="card text-center py-10">
          <p className="text-red-500 font-medium">⚠️ {error}</p>
          <button onClick={load} className="btn btn-secondary btn-sm mt-3">Retry</button>
        </div>
      ) : roles.length === 0 ? (
        <div className="card flex flex-col items-center justify-center py-16 gap-3">
          <div className="w-14 h-14 rounded-full bg-surface-2 grid place-items-center">
            <Shield size={24} className="text-line-strong" />
          </div>
          <p className="text-ink font-medium">No roles yet</p>
          <p className="text-muted text-sm">Create your first role to manage permissions.</p>
          <button onClick={openCreate} className="btn btn-primary btn-sm mt-1">Create Role</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {roles.map((r) => {
            const RIcon = ROLE_ICONS[r.name] || Shield;
            const colors = ROLE_COLORS[r.name] || defaultColors;
            return (
              <div key={(r.id || r._id)} className="card group hover:shadow-subtle transition-all duration-200 hover:-translate-y-0.5 relative">
                {/* Actions */}
                <div className="absolute top-3 right-3 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => openEdit(r)} disabled={r.isSuperAdmin}
                    className="btn btn-icon btn-secondary !h-7 !w-7"
                    title={r.isSuperAdmin ? 'Super Admin is fixed' : 'Edit'}>
                    <Pencil size={12} />
                  </button>
                  <button onClick={() => remove(r)} disabled={r.isSystem}
                    className="btn btn-icon btn-secondary !h-7 !w-7 text-red-400" title="Delete">
                    <Trash2 size={12} />
                  </button>
                </div>

                {/* Icon */}
                <div className={`w-12 h-12 rounded-xl grid place-items-center mb-3 ${colors.bg}`}>
                  <RIcon size={20} className={colors.text} />
                </div>

                {/* Name */}
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="text-sm font-semibold text-ink">{r.name}</h3>
                  {r.isSystem && <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-surface-3 text-muted">system</span>}
                </div>

                <p className="text-xs text-muted line-clamp-2 mb-3">{r.description || 'No description'}</p>

                {/* Scope */}
                <div className="mt-auto pt-3 border-t border-line">
                  {r.isSuperAdmin ? (
                    <span className="badge badge-success !text-xs">Full access</span>
                  ) : (
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted">{r.permissions?.length || 0} module(s)</span>
                      <span className="text-xs text-ink-2 font-medium">{countPerms(r)}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Editor Modal */}
      {editor && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto" onClick={() => setEditor(null)}>
          {/* Backdrop */}
          <div className="fixed inset-0 bg-ink/30 backdrop-blur-sm" style={{ animation: 'fadeIn 0.2s ease' }} />

          {/* Modal */}
          <form onSubmit={save} onClick={(e) => e.stopPropagation()}
            className="relative bg-paper rounded-2xl border border-line shadow-xl w-full max-w-2xl my-8 mx-4 overflow-hidden"
            style={{ animation: 'scaleIn 0.25s var(--ease-premium)' }}>

            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-line bg-surface-2">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-ink grid place-items-center">
                  <Shield size={16} className="text-paper" />
                </div>
                <h2 className="text-lg font-semibold text-ink">{editor.mode === 'edit' ? 'Edit Role' : 'New Role'}</h2>
              </div>
              <button type="button" onClick={() => setEditor(null)} className="btn btn-icon btn-secondary !h-8 !w-8">
                <X size={16} />
              </button>
            </div>

            {/* Body */}
            <div className="px-6 py-5 space-y-5 max-h-[70vh] overflow-y-auto">
              {/* Name & Description */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="form-label mb-1 block">Name *</label>
                  <input name="name" defaultValue={editor.data.name || ''} className="form-input" required placeholder="e.g. Content Manager" />
                </div>
                <div>
                  <label className="form-label mb-1 block">Description</label>
                  <input name="description" defaultValue={editor.data.description || ''} className="form-input" placeholder="Brief description" />
                </div>
              </div>

              {/* Permission Matrix */}
              <div>
                <label className="form-label mb-2 block">Permissions</label>
                <div className="border border-line rounded-xl overflow-hidden">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-surface-2">
                        <th className="p-3 text-left text-xs uppercase text-muted font-semibold tracking-wider">Module</th>
                        {matrix.actions.map((a) => (
                          <th key={a} className="p-3 text-center">
                            <button type="button" onClick={() => toggleAllAction(a)}
                              className="text-xs uppercase text-muted font-semibold tracking-wider hover:text-ink transition-colors capitalize">
                              {a}
                            </button>
                          </th>
                        ))}
                        <th className="p-3 text-center text-xs uppercase text-muted font-semibold tracking-wider">All</th>
                      </tr>
                    </thead>
                    <tbody>
                      {matrix.modules.map((mod) => {
                        const allChecked = matrix.actions.every((a) => editor.perms[mod]?.has(a));
                        const someChecked = matrix.actions.some((a) => editor.perms[mod]?.has(a));
                        return (
                          <tr key={mod} className="border-t border-line hover:bg-surface-2/50 transition-colors">
                            <td className="p-3 text-ink font-medium capitalize">{mod}</td>
                            {matrix.actions.map((a) => {
                              const checked = editor.perms[mod]?.has(a) || false;
                              return (
                                <td key={a} className="p-3 text-center">
                                  <button type="button" onClick={() => togglePerm(mod, a)}
                                    className={`w-5 h-5 rounded transition-all duration-150 grid place-items-center ${
                                      checked
                                        ? 'bg-ink text-paper shadow-sm'
                                        : 'bg-surface-2 border border-line hover:border-ink-2'
                                    }`}>
                                    {checked && <CheckSquare size={12} />}
                                  </button>
                                </td>
                              );
                            })}
                            <td className="p-3 text-center">
                              <button type="button" onClick={() => toggleAllModule(mod)}
                                className={`w-5 h-5 rounded transition-all duration-150 grid place-items-center ${
                                  allChecked
                                    ? 'bg-emerald-500 text-white shadow-sm'
                                    : someChecked
                                      ? 'bg-amber-100 border border-amber-300'
                                      : 'bg-surface-2 border border-line hover:border-ink-2'
                                }`}>
                                {allChecked && <CheckSquare size={12} />}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-line bg-surface-2">
              <button type="button" onClick={() => setEditor(null)} className="btn btn-secondary">Cancel</button>
              <button type="submit" className="btn btn-primary">{editor.mode === 'edit' ? 'Update Role' : 'Create Role'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
