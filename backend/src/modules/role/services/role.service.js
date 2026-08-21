/**
 * Role Service — MySQL
 */
const roleModel = require('../models/role.model');
const ApiError = require('../../../common/utils/ApiError');
const { ALL_MODULES, ALL_ACTIONS } = require('../../../common/constants/permissions');
const pool = require('../../../common/config/db.config');

class RoleService {
  async getAll() {
    return roleModel.findAll();
  }

  async getById(id) {
    const role = await roleModel.findById(id);
    if (!role) throw ApiError.notFound('Role not found');
    return role;
  }

  getMatrixOptions() {
    return { modules: ALL_MODULES, actions: ALL_ACTIONS };
  }

  async create(data) {
    const exists = await roleModel.findByName(data.name.trim());
    if (exists) throw ApiError.conflict('A role with this name already exists');
    return roleModel.create({
      name: data.name.trim(),
      description: data.description,
      permissions: data.permissions || [],
    });
  }

  async update(id, data) {
    const role = await roleModel.findById(id);
    if (!role) throw ApiError.notFound('Role not found');
    return roleModel.update(id, {
      name: data.name,
      description: data.description,
      permissions: data.permissions,
    });
  }

  async delete(id) {
    const role = await roleModel.findById(id);
    if (!role) throw ApiError.notFound('Role not found');
    if (role.isSystem) throw ApiError.badRequest('System roles cannot be deleted');
    if (role.isSuperAdmin) throw ApiError.badRequest('The Super Admin role cannot be deleted');

    const inUse = await roleModel.countUsersWithRole(id);
    if (inUse > 0) {
      throw ApiError.badRequest(`This role is assigned to ${inUse} user(s). Reassign them first.`);
    }
    return roleModel.delete(id);
  }

  async assignToUser(userId, roleId) {
    const [userRows] = await pool.query('SELECT id, role, admin_role_id FROM users WHERE id = ?', [userId]);
    const user = userRows[0];
    if (!user) throw ApiError.notFound('User not found');
    if (user.role !== 'admin') {
      throw ApiError.badRequest('Only admin users can be assigned an admin role');
    }

    if (!roleId) {
      await this._guardLastSuperAdmin(user, null);
      await pool.query('UPDATE users SET admin_role_id = NULL WHERE id = ?', [userId]);
      return { _id: userId, adminRole: null };
    }

    const role = await roleModel.findById(roleId);
    if (!role) throw ApiError.notFound('Role not found');

    await this._guardLastSuperAdmin(user, role);
    await pool.query('UPDATE users SET admin_role_id = ? WHERE id = ?', [roleId, userId]);
    return { _id: userId, adminRole: roleId };
  }

  async _guardLastSuperAdmin(user, newRole) {
    const [currentRoleRows] = user.admin_role_id
      ? await pool.query('SELECT is_super_admin FROM roles WHERE id = ?', [user.admin_role_id])
      : [[]];
    const currentRole = currentRoleRows[0];
    const wasSuper = (currentRole?.is_super_admin) || (!user.admin_role_id);
    const willBeSuper = newRole ? newRole.isSuperAdmin : false;
    if (!wasSuper || willBeSuper) return;

    const superRoleIds = await roleModel.findSuperAdminRoleIds();
    let explicitSupers = 0;
    if (superRoleIds.length > 0) {
      const [rows] = await pool.query(
        `SELECT COUNT(*) as cnt FROM users WHERE id != ? AND role = 'admin' AND admin_role_id IN (?)`,
        [user.id, superRoleIds]
      );
      explicitSupers = rows[0].cnt || 0;
    }
    const [impRows] = await pool.query(
      `SELECT COUNT(*) as cnt FROM users WHERE id != ? AND role = 'admin' AND (admin_role_id IS NULL)`,
      [user.id]
    );
    const implicitSupers = impRows[0].cnt || 0;

    if (explicitSupers + implicitSupers === 0) {
      throw ApiError.badRequest('Cannot remove the last Super Admin. Assign another first.');
    }
  }
}

module.exports = new RoleService();
