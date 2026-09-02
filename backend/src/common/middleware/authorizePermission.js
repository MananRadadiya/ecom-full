const ApiError = require('../utils/ApiError');
const roleModel = require('../../modules/role/models/role.model');
const { ROLES } = require('../constants');

/**
 * Granular permission middleware. Supports single module or array of allowed modules.
 *
 *   router.get('/delivery-partners', authenticate, authorizePermission(['logistics', 'orders'], 'read'), handler)
 */
const authorizePermission = (moduleOrModules, action) => {
  return async (req, res, next) => {
    try {
      const user = req.user;
      if (!user) return next(ApiError.unauthorized('Authentication required'));

      // 1. Super Admin always has full unrestricted access
      if (
        user.role === ROLES.SUPER_ADMIN ||
        user.role === 'super_admin' ||
        user.adminRole?.isSuperAdmin === true
      ) {
        return next();
      }

      // 2. Only admins / staff may reach admin routes
      if (user.role !== ROLES.ADMIN && user.role !== 'admin') {
        return next(ApiError.forbidden('Access Denied: Administrative access is required to perform this action.'));
      }

      // 3. Resolve role ID
      const adminRoleId =
        typeof user.adminRole === 'object' && user.adminRole !== null
          ? user.adminRole.id
          : (user.admin_role_id || user.adminRole);

      if (!adminRoleId) {
        return next(ApiError.forbidden('Access Denied: No administrative role has been assigned to your account.'));
      }

      // 4. Load (and cache) the assigned role
      let role = req._loadedAdminRole;
      if (!role) {
        role = await roleModel.findById(adminRoleId);
        req._loadedAdminRole = role;
      }

      if (!role) {
        return next(ApiError.forbidden('Access Denied: Your assigned role no longer exists. Please contact an administrator.'));
      }

      if (role.isSuperAdmin) {
        return next();
      }

      const modules = Array.isArray(moduleOrModules) ? moduleOrModules : [moduleOrModules];
      const hasPerm = modules.some((mod) => role.can(mod, action));

      if (hasPerm) {
        return next();
      }

      return next(
        ApiError.forbidden(
          `Access Denied: Your role (${role.name || 'Staff'}) does not have permission to ${action} ${modules.join('/')}. Please contact a Super Administrator.`
        )
      );
    } catch (err) {
      return next(err);
    }
  };
};

module.exports = authorizePermission;
