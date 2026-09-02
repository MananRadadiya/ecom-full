import { useState, useEffect } from 'react';
import { useConfirm } from '../../context/ConfirmContext';
import { roleService } from '../../lib/roleService';
import {
  Shield, Plus, Pencil, Trash2, Crown, Users, Warehouse, Headphones,
  CheckSquare, Square, ChevronDown, ChevronRight, X, UserPlus, Search,
  Mail, Phone, Clock, KeyRound, Sparkles, Check, AlertCircle, ShieldCheck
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

const defaultColors = { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200' };

export default function Roles() {
  const confirm = useConfirm();
  const [activeTab, setActiveTab] = useState('roles'); // 'roles' | 'staff'
  const [roles, setRoles] = useState([]);
  const [matrix, setMatrix] = useState({ modules: [], actions: [] });
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchStaff, setSearchStaff] = useState('');
  
  // Modals
  const [editor, setEditor] = useState(null);
  const [addStaffModal, setAddStaffModal] = useState(false);
  const [savingStaff, setSavingStaff] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [r, m, s] = await Promise.all([
        roleService.list(),
        roleService.matrix(),
        roleService.staffList(),
      ]);
      setRoles(r.data || []);
      setMatrix(m.data || { modules: [], actions: [] });
      setStaffList(s.data || []);
    } catch (err) {
      setError(err.message || 'Failed to load roles data');
      toast.error(err.message || 'Failed to load roles');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toPermMap = (permissions = []) => {
    const map = {};
    permissions.forEach((p) => {
      map[p.module] = new Set(p.actions);
    });
    return map;
  };

  const openCreate = () => {
    setEditor({
      mode: 'create',
      data: { name: '', description: '' },
      perms: {},
    });
  };

  const openEdit = (role) => {
    setEditor({
      mode: 'edit',
      data: role,
      perms: toPermMap(role.permissions),
    });
  };

  const togglePerm = (module, action) => {
    setEditor((ed) => {
      const perms = { ...ed.perms };
      const set = new Set(perms[module] || []);
      if (set.has(action)) set.delete(action);
      else set.add(action);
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
        if (allChecked) set.delete(action);
        else set.add(action);
        perms[m] = set;
      });
      return { ...ed, perms };
    });
  };

  const applyTemplate = (type) => {
    setEditor((ed) => {
      const perms = {};
      if (type === 'all') {
        matrix.modules.forEach((m) => {
          perms[m] = new Set(matrix.actions);
        });
      } else if (type === 'read-only') {
        matrix.modules.forEach((m) => {
          perms[m] = new Set(['read']);
        });
      } else if (type === 'commerce') {
        ['orders', 'products', 'categories', 'inventory', 'customers'].forEach((m) => {
          if (matrix.modules.includes(m)) perms[m] = new Set(['create', 'read', 'update']);
        });
      } else if (type === 'support') {
        ['orders', 'customers', 'reviews', 'coupons'].forEach((m) => {
          if (matrix.modules.includes(m)) perms[m] = new Set(['read', 'update']);
        });
      }
      return { ...ed, perms };
    });
    toast.success('Permission template applied');
  };

  const saveRole = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const permissions = Object.entries(editor.perms)
      .map(([module, set]) => ({ module, actions: Array.from(set) }))
      .filter((p) => p.actions.length);

    const body = {
      name: fd.get('name'),
      description: fd.get('description'),
      permissions,
    };

    try {
      if (editor.mode === 'edit') {
        await roleService.update((editor.data.id || editor.data._id), body);
        toast.success(`Role "${body.name}" updated successfully`);
      } else {
        await roleService.create(body);
        toast.success(`Role "${body.name}" created successfully`);
      }
      setEditor(null);
      load();
    } catch (err) {
      toast.error(err.message || 'Save failed');
    }
  };

  const removeRole = async (role) => {
    if (role.isSystem) return toast.error('System core roles cannot be deleted');
    if (role.userCount > 0) return toast.error(`Cannot delete: ${role.userCount} staff member(s) are assigned to this role. Reassign them first.`);
    
    if (!(await confirm({ title: 'Delete Role', message: `Are you sure you want to delete "${role.name}"? This cannot be undone.` }))) return;
    
    try {
      await roleService.remove((role.id || role._id));
      toast.success('Role deleted successfully');
      load();
    } catch (err) {
      toast.error(err.message || 'Failed to delete role');
    }
  };

  const handleRoleAssign = async (userId, roleId) => {
    try {
      await roleService.assign(userId, roleId ? Number(roleId) : null);
      toast.success('Staff role updated dynamically');
      load();
    } catch (err) {
      toast.error(err.message || 'Failed to update staff role');
    }
  };

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    setSavingStaff(true);
    const fd = new FormData(e.target);
    const body = {
      name: fd.get('name'),
      email: fd.get('email'),
      mobile: fd.get('mobile'),
      password: fd.get('password') || 'Admin@1234',
      roleId: fd.get('roleId') ? Number(fd.get('roleId')) : null,
    };

    try {
      await roleService.createStaff(body);
      toast.success(`Staff member ${body.name} added successfully`);
      setAddStaffModal(false);
      load();
    } catch (err) {
      toast.error(err.message || 'Failed to create staff member');
    } finally {
      setSavingStaff(false);
    }
  };

  const countPerms = (role) => {
    if (role.isSuperAdmin) return 'Full Unrestricted Access';
    const total = (role.permissions || []).reduce((s, p) => s + p.actions.length, 0);
    return `${total} permission${total !== 1 ? 's' : ''}`;
  };

  const filteredStaff = staffList.filter((s) => {
    const q = searchStaff.toLowerCase();
    return s.name?.toLowerCase().includes(q) || s.email?.toLowerCase().includes(q) || s.roleName?.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      {/* ─── Header & Tab Switcher ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink tracking-tight flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-100 text-[#C46B2C] grid place-items-center">
              <Shield size={20} />
            </div>
            Roles & Permissions Hub
          </h1>
          <p className="text-sm text-muted mt-1">
            Configure dynamic granular module × action RBAC permissions and manage assigned staff.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'roles' ? (
            <button onClick={openCreate} className="btn btn-primary gap-1.5 shadow-sm">
              <Plus size={16} /> Add Custom Role
            </button>
          ) : (
            <button onClick={() => setAddStaffModal(true)} className="btn btn-primary gap-1.5 shadow-sm">
              <UserPlus size={16} /> Add Staff Member
            </button>
          )}
        </div>
      </div>

      {/* ─── Navigation Tabs ─── */}
      <div className="flex border-b border-line gap-6 text-sm font-medium">
        <button
          onClick={() => setActiveTab('roles')}
          className={`pb-3 relative flex items-center gap-2 transition-colors ${
            activeTab === 'roles' ? 'text-[#C46B2C] font-semibold' : 'text-muted hover:text-ink'
          }`}
        >
          <Shield size={16} />
          <span>Roles & Permissions ({roles.length})</span>
          {activeTab === 'roles' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#C46B2C] rounded-t-full" />
          )}
        </button>

        <button
          onClick={() => setActiveTab('staff')}
          className={`pb-3 relative flex items-center gap-2 transition-colors ${
            activeTab === 'staff' ? 'text-[#C46B2C] font-semibold' : 'text-muted hover:text-ink'
          }`}
        >
          <Users size={16} />
          <span>Staff & Role Assignment ({staffList.length})</span>
          {activeTab === 'staff' && (
            <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#C46B2C] rounded-t-full" />
          )}
        </button>
      </div>

      {/* ─── TAB 1: ROLES OVERVIEW ─── */}
      {activeTab === 'roles' && (
        <div className="space-y-6">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="card h-48 animate-pulse">
                  <div className="w-12 h-12 rounded-xl bg-surface-2 mb-3" />
                  <div className="h-4 w-28 bg-surface-2 rounded mb-2" />
                  <div className="h-3 w-full bg-surface-2 rounded mb-4" />
                  <div className="h-4 w-20 bg-surface-2 rounded mt-auto" />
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
              <p className="text-ink font-medium">No roles defined</p>
              <p className="text-muted text-sm">Create your first role to manage granular admin permissions.</p>
              <button onClick={openCreate} className="btn btn-primary btn-sm mt-1">Create Role</button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {roles.map((r) => {
                const RIcon = ROLE_ICONS[r.name] || Shield;
                const colors = ROLE_COLORS[r.name] || defaultColors;
                return (
                  <div
                    key={(r.id || r._id)}
                    className="card group hover:shadow-subtle transition-all duration-200 hover:-translate-y-0.5 relative flex flex-col border border-line"
                  >
                    {/* Top action buttons */}
                    <div className="absolute top-3 right-3 flex items-center gap-1.5 opacity-90 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => openEdit(r)}
                        disabled={r.isSuperAdmin}
                        className="btn btn-icon btn-secondary !h-7 !w-7 hover:border-[#C46B2C] hover:text-[#C46B2C]"
                        title={r.isSuperAdmin ? 'Super Admin permissions are fixed full access' : 'Edit Permissions'}
                      >
                        <Pencil size={12} />
                      </button>
                      {!r.isSystem && (
                        <button
                          onClick={() => removeRole(r)}
                          className="btn btn-icon btn-secondary !h-7 !w-7 text-red-500 hover:bg-red-50 hover:border-red-200"
                          title="Delete Custom Role"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>

                    {/* Role Icon */}
                    <div className={`w-11 h-11 rounded-xl grid place-items-center mb-3 ${colors.bg}`}>
                      <RIcon size={20} className={colors.text} />
                    </div>

                    {/* Name & Badge */}
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-sm font-bold text-ink">{r.name}</h3>
                      {r.isSystem ? (
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-surface-3 text-muted">
                          System
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-orange-100 text-[#C46B2C]">
                          Custom
                        </span>
                      )}
                    </div>

                    {/* Description */}
                    <p className="text-xs text-muted line-clamp-2 mb-3 min-h-[32px]">
                      {r.description || 'Custom administrative role.'}
                    </p>

                    {/* Scope & Assigned Staff Count */}
                    <div className="mt-auto pt-3 border-t border-line space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted flex items-center gap-1">
                          <Users size={12} /> Members:
                        </span>
                        <span className="font-semibold text-ink">
                          {r.userCount || 0} assigned
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted">Access:</span>
                        {r.isSuperAdmin ? (
                          <span className="text-emerald-700 font-semibold">Full Access</span>
                        ) : (
                          <span className="text-ink-2 font-medium">
                            {r.permissions?.length || 0} module(s)
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ─── TAB 2: STAFF ASSIGNMENT TABLE ─── */}
      {activeTab === 'staff' && (
        <div className="space-y-4">
          {/* Search bar */}
          <div className="card p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm w-full">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <input
                type="text"
                placeholder="Search staff by name, email, or role..."
                value={searchStaff}
                onChange={(e) => setSearchStaff(e.target.value)}
                className="form-input pl-9 text-sm w-full"
              />
            </div>
            <div className="text-xs text-muted">
              Showing <span className="font-semibold text-ink">{filteredStaff.length}</span> staff member(s)
            </div>
          </div>

          {/* Staff Table */}
          <div className="card overflow-hidden p-0 border border-line">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-surface-2 text-xs uppercase text-muted font-semibold border-b border-line">
                  <tr>
                    <th className="px-4 py-3">Staff Member</th>
                    <th className="px-4 py-3">Email & Contact</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Assigned Role (Live Dynamic)</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filteredStaff.map((staff) => (
                    <tr key={staff.id} className="hover:bg-surface-2/40 transition-colors">
                      {/* Name & Avatar */}
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-ink text-paper font-bold text-xs grid place-items-center">
                            {staff.name?.[0]?.toUpperCase() || 'A'}
                          </div>
                          <div>
                            <div className="font-semibold text-ink">{staff.name}</div>
                            <div className="text-[11px] text-muted capitalize">Account: {staff.role}</div>
                          </div>
                        </div>
                      </td>

                      {/* Email & Phone */}
                      <td className="px-4 py-3.5 text-xs text-muted">
                        <div className="flex items-center gap-1.5 text-ink font-mono">
                          <Mail size={12} className="text-muted" /> {staff.email}
                        </div>
                        {staff.mobile && (
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <Phone size={12} className="text-muted" /> {staff.mobile}
                          </div>
                        )}
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3.5">
                        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                          {staff.status || 'active'}
                        </span>
                      </td>

                      {/* Dynamic Role Dropdown */}
                      <td className="px-4 py-3.5">
                        <select
                          value={staff.adminRoleId || (staff.role === 'super_admin' ? '1' : '')}
                          onChange={(e) => handleRoleAssign(staff.id, e.target.value)}
                          className="form-input text-xs font-medium py-1 px-2.5 max-w-[200px]"
                        >
                          {roles.map((r) => (
                            <option key={(r.id || r._id)} value={(r.id || r._id)}>
                              {r.name} {r.isSuperAdmin ? '(Full Access)' : ''}
                            </option>
                          ))}
                        </select>
                      </td>

                      {/* Info / Quick view */}
                      <td className="px-4 py-3.5 text-right">
                        <span className="text-xs text-muted">
                          ID: #{staff.id}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {filteredStaff.length === 0 && (
                    <tr>
                      <td colSpan="5" className="px-4 py-8 text-center text-muted">
                        No staff members found matching your search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ─── ROLE & PERMISSION MATRIX MODAL ─── */}
      {editor && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto" onClick={() => setEditor(null)}>
          <div className="fixed inset-0 bg-ink/40 backdrop-blur-sm" style={{ animation: 'fadeIn 0.2s ease' }} />

          <form
            onSubmit={saveRole}
            onClick={(e) => e.stopPropagation()}
            className="relative bg-paper rounded-2xl border border-line shadow-2xl w-full max-w-3xl my-8 mx-4 overflow-hidden"
            style={{ animation: 'scaleIn 0.25s var(--ease-premium)' }}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-line bg-surface-2">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#C46B2C] text-white grid place-items-center">
                  <Shield size={18} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-ink">
                    {editor.mode === 'edit' ? `Edit Role: ${editor.data.name}` : 'Create Dynamic Role'}
                  </h2>
                  <p className="text-xs text-muted">Grant granular module × action access rights.</p>
                </div>
              </div>
              <button type="button" onClick={() => setEditor(null)} className="btn btn-icon btn-secondary !h-8 !w-8">
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="px-6 py-5 space-y-5 max-h-[72vh] overflow-y-auto">
              {/* Name & Description */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="form-label mb-1 block">Role Name *</label>
                  <input
                    name="name"
                    defaultValue={editor.data.name || ''}
                    disabled={editor.data.isSuperAdmin}
                    className="form-input"
                    required
                    placeholder="e.g. Marketing Lead, Support Specialist"
                  />
                </div>
                <div>
                  <label className="form-label mb-1 block">Description</label>
                  <input
                    name="description"
                    defaultValue={editor.data.description || ''}
                    className="form-input"
                    placeholder="Short description of duties"
                  />
                </div>
              </div>

              {/* Quick Template Buttons */}
              <div className="flex items-center gap-2 flex-wrap text-xs">
                <span className="text-muted font-medium mr-1">Quick Presets:</span>
                <button
                  type="button"
                  onClick={() => applyTemplate('all')}
                  className="px-2.5 py-1 rounded bg-surface-2 hover:bg-surface-3 border border-line text-ink font-medium transition-colors"
                >
                  All Permissions
                </button>
                <button
                  type="button"
                  onClick={() => applyTemplate('commerce')}
                  className="px-2.5 py-1 rounded bg-surface-2 hover:bg-surface-3 border border-line text-ink font-medium transition-colors"
                >
                  Commerce Operations
                </button>
                <button
                  type="button"
                  onClick={() => applyTemplate('support')}
                  className="px-2.5 py-1 rounded bg-surface-2 hover:bg-surface-3 border border-line text-ink font-medium transition-colors"
                >
                  Customer Support
                </button>
                <button
                  type="button"
                  onClick={() => applyTemplate('read-only')}
                  className="px-2.5 py-1 rounded bg-surface-2 hover:bg-surface-3 border border-line text-ink font-medium transition-colors"
                >
                  Read Only
                </button>
              </div>

              {/* Permission Matrix */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="form-label block">Granular Permission Matrix</label>
                  <span className="text-[11px] text-muted">Click column headers or 'All' to batch toggle</span>
                </div>

                <div className="border border-line rounded-xl overflow-hidden shadow-xs">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-surface-2 border-b border-line">
                        <th className="p-3 text-left text-xs uppercase text-muted font-semibold tracking-wider">
                          Module
                        </th>
                        {matrix.actions.map((a) => (
                          <th key={a} className="p-3 text-center">
                            <button
                              type="button"
                              onClick={() => toggleAllAction(a)}
                              className="text-xs uppercase text-muted font-bold tracking-wider hover:text-[#C46B2C] transition-colors capitalize inline-flex items-center gap-1"
                              title={`Toggle all ${a}`}
                            >
                              {a}
                            </button>
                          </th>
                        ))}
                        <th className="p-3 text-center text-xs uppercase text-muted font-semibold tracking-wider">
                          Row All
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {matrix.modules.map((mod) => {
                        const allChecked = matrix.actions.every((a) => editor.perms[mod]?.has(a));
                        const someChecked = matrix.actions.some((a) => editor.perms[mod]?.has(a));
                        return (
                          <tr key={mod} className="hover:bg-surface-2/50 transition-colors">
                            <td className="p-3 text-ink font-semibold capitalize text-xs">
                              {mod.replace(/_/g, ' ')}
                            </td>
                            {matrix.actions.map((a) => {
                              const checked = editor.perms[mod]?.has(a) || false;
                              return (
                                <td key={a} className="p-3 text-center">
                                  <button
                                    type="button"
                                    onClick={() => togglePerm(mod, a)}
                                    className={`w-6 h-6 rounded-md transition-all duration-150 inline-grid place-items-center ${
                                      checked
                                        ? 'bg-[#C46B2C] text-white shadow-xs'
                                        : 'bg-surface-2 border border-line hover:border-ink'
                                    }`}
                                  >
                                    {checked && <Check size={14} strokeWidth={2.5} />}
                                  </button>
                                </td>
                              );
                            })}
                            <td className="p-3 text-center">
                              <button
                                type="button"
                                onClick={() => toggleAllModule(mod)}
                                className={`w-6 h-6 rounded-md transition-all duration-150 inline-grid place-items-center ${
                                  allChecked
                                    ? 'bg-emerald-600 text-white shadow-xs'
                                    : someChecked
                                      ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                      : 'bg-surface-2 border border-line hover:border-ink'
                                }`}
                              >
                                {allChecked && <Check size={14} strokeWidth={2.5} />}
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

            {/* Modal Footer */}
            <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-line bg-surface-2">
              <button type="button" onClick={() => setEditor(null)} className="btn btn-secondary">
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                {editor.mode === 'edit' ? 'Save Changes' : 'Create Role'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ─── ADD STAFF MEMBER MODAL ─── */}
      {addStaffModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto" onClick={() => setAddStaffModal(false)}>
          <div className="fixed inset-0 bg-ink/40 backdrop-blur-sm" style={{ animation: 'fadeIn 0.2s ease' }} />

          <form
            onSubmit={handleCreateStaff}
            onClick={(e) => e.stopPropagation()}
            className="relative bg-paper rounded-2xl border border-line shadow-2xl w-full max-w-md my-12 mx-4 overflow-hidden"
            style={{ animation: 'scaleIn 0.25s var(--ease-premium)' }}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-line bg-surface-2">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#C46B2C] text-white grid place-items-center">
                  <UserPlus size={18} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-ink">Add Staff Member</h2>
                  <p className="text-xs text-muted">Create admin account with assigned role.</p>
                </div>
              </div>
              <button type="button" onClick={() => setAddStaffModal(false)} className="btn btn-icon btn-secondary !h-8 !w-8">
                <X size={16} />
              </button>
            </div>

            <div className="px-6 py-5 space-y-4">
              <div>
                <label className="form-label mb-1 block">Full Name *</label>
                <input name="name" required className="form-input" placeholder="e.g. Rahul Sharma" />
              </div>

              <div>
                <label className="form-label mb-1 block">Email Address *</label>
                <input name="email" type="email" required className="form-input" placeholder="e.g. rahul@groceryhub.com" />
              </div>

              <div>
                <label className="form-label mb-1 block">Phone / Mobile</label>
                <input name="mobile" className="form-input" placeholder="e.g. 9876543210" />
              </div>

              <div>
                <label className="form-label mb-1 block">Password</label>
                <input
                  name="password"
                  type="password"
                  defaultValue="Admin@1234"
                  className="form-input font-mono text-xs"
                  placeholder="Leave default or enter custom"
                />
                <span className="text-[11px] text-muted mt-1 block">Default: Admin@1234</span>
              </div>

              <div>
                <label className="form-label mb-1 block">Assigned Dynamic Role *</label>
                <select name="roleId" className="form-input">
                  {roles.map((r) => (
                    <option key={(r.id || r._id)} value={(r.id || r._id)}>
                      {r.name} {r.isSuperAdmin ? '(Super Admin)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-line bg-surface-2">
              <button type="button" onClick={() => setAddStaffModal(false)} className="btn btn-secondary">
                Cancel
              </button>
              <button type="submit" disabled={savingStaff} className="btn btn-primary">
                {savingStaff ? 'Saving...' : 'Add Member'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
