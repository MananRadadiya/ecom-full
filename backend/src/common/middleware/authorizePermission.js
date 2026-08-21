const ApiError = require('../utils/ApiError');
const roleModel = require('../../modules/role/models/role.model');
const { ROLES } = require('../constants');

/**
 * Granular permission middleware. Use AFTER authenticate.
 *
 *   router.post('/', authenticate, authorizePermission('products', 'create'), handler)
 *
 * Authorization order (all backward-compatible):
 *   1. Not an admin (role !== 'admin')           → 403.
 *   2. Admin with NO adminRole assigned           → implicit SUPER ADMIN → allow.
 *      (Preserves every existing admin's full access after this stage ships.)
 *   3. Admin WITH an adminRole                    → check the role's permission matrix.
 *        - role.isSuperAdmin                       → allow.
 *        - role grants { module, action }          → allow.
 *        - otherwise                               → 403.
 *
 * The role is loaded once per request (cached on req._loadedAdminRole) so multiple
 * permission checks in one request don't re-query the database.
 */
const authorizePermission = (module, action) => {
  return async (req, res, next) => {
    try {
      const user = req.user;
      if (!user) return next(ApiError.unauthorized('Authentication required'));

      // Only admins may reach admin routes at all.
      if (user.role !== ROLES.ADMIN && user.role !== ROLES.SUPER_ADMIN) {
        return next(ApiError.forbidden('You do not have permission to perform this action'));
      }

      // Explicit super admin check: only allow if user.role is exactly SUPER_ADMIN
      const adminRoleId = user.adminRole || user.admin_role_id;
      if (!adminRoleId) {
        if (user.role === ROLES.SUPER_ADMIN) return next();
        return next(ApiError.forbidden('You do not have a granular role assigned to access this resource'));
      }

      // Load (and cache) the assigned role.
      let role = req._loadedAdminRole;
      if (!role) {
        role = await roleModel.findById(adminRoleId);
        req._loadedAdminRole = role;
      }

      // Role missing/deleted → fail closed (treat as no permissions).
      if (!role) {
        return next(ApiError.forbidden('Your assigned role no longer exists. Contact an administrator.'));
      }

      if (role.can(module, action)) return next();

      return next(ApiError.forbidden('You do not have permission to perform this action'));
    } catch (err) {
      return next(err);
    }
  };
};

module.exports = authorizePermission;
