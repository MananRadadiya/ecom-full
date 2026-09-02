import { useMemo } from 'react';
import { useAuth } from '../context/AuthContext';

/**
 * Custom hook to check dynamic role permissions for the logged in admin user.
 */
export function usePermissions() {
  const { user: rawUser } = useAuth();

  return useMemo(() => {
    const user = rawUser?.user || rawUser;

    if (!user) {
      return {
        isSuperAdmin: false,
        roleName: 'Guest',
        can: () => false,
        hasModule: () => false,
        permissions: [],
      };
    }

    const isSuperAdmin = user.role === 'super_admin' || !!user.adminRole?.isSuperAdmin;
    const roleName = user.adminRole?.name || (isSuperAdmin ? 'Super Admin' : (user.roleName || 'Administrator'));
    const permissions = user.adminRole?.permissions || [];

    const can = (module, action = 'read') => {
      if (isSuperAdmin) return true;
      if (!module) return true;
      const mod = String(module).toLowerCase().trim();
      const act = String(action).toLowerCase().trim();

      const perm = permissions.find((p) => String(p.module).toLowerCase().trim() === mod);
      if (!perm) return false;
      return (perm.actions || []).some((a) => String(a).toLowerCase().trim() === act);
    };

    const hasModule = (module) => {
      if (isSuperAdmin) return true;
      if (!module) return true;
      const mod = String(module).toLowerCase().trim();
      const perm = permissions.find((p) => String(p.module).toLowerCase().trim() === mod);
      return !!(perm && perm.actions && perm.actions.length > 0);
    };

    return {
      isSuperAdmin,
      roleName,
      can,
      hasModule,
      permissions,
    };
  }, [rawUser]);
}

export default usePermissions;
