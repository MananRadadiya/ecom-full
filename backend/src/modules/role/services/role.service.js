/**
 * Role Service — MySQL
 */
const roleModel = require('../models/role.model');
const ApiError = require('../../../common/utils/ApiError');
const { ALL_MODULES, ALL_ACTIONS } = require('../../../common/constants/permissions');
const pool = require('../../../common/config/db.config');
const bcrypt = require('bcryptjs');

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
    if (role.isSuperAdmin && data.name && data.name !== 'Super Admin') {
      throw ApiError.badRequest('Super Admin role name cannot be modified');
    }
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
    if (user.role !== 'admin' && user.role !== 'super_admin') {
      throw ApiError.badRequest('Only admin/staff users can be assigned an admin role');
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
    return { _id: userId, adminRole: roleId, roleName: role.name };
  }

  async getStaffUsers() {
    return roleModel.getStaffUsers();
  }

  async createStaffUser({ name, email, password, mobile, roleId }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [cleanEmail]);
    if (existing.length > 0) {
      throw ApiError.conflict('A user with this email already exists');
    }

    let assignedRoleId = roleId ? Number(roleId) : null;
    if (assignedRoleId) {
      const role = await roleModel.findById(assignedRoleId);
      if (!role) throw ApiError.notFound('Assigned role not found');
    } else {
      // Default to Store Manager or Customer Support if none provided
      const defaultRole = await roleModel.findByName('Customer Support');
      assignedRoleId = defaultRole ? defaultRole.id : null;
    }

    const hashedPassword = await bcrypt.hash(password || 'Admin@1234', 10);
    const [uRes] = await pool.query(
      `INSERT INTO users (name, email, password, mobile, role, status, admin_role_id) VALUES (?,?,?,?,?,?,?)`,
      [name.trim(), cleanEmail, hashedPassword, mobile || '9999900000', 'admin', 'active', assignedRoleId]
    );

    const newUserId = uRes.insertId;
    await pool.query(
      `INSERT INTO admin_profiles (user_id, name, email, admin_role_id, email_verified, mobile, last_login) VALUES (?,?,?,?,1,?,NOW())`,
      [newUserId, name.trim(), cleanEmail, assignedRoleId, mobile || '9999900000']
    );

    return {
      id: newUserId,
      _id: newUserId,
      name: name.trim(),
      email: cleanEmail,
      mobile: mobile || '9999900000',
      role: 'admin',
      adminRoleId: assignedRoleId,
      status: 'active',
    };
  }

  async _guardLastSuperAdmin(user, newRole) {
    const [currentRoleRows] = user.admin_role_id
      ? await pool.query('SELECT is_super_admin FROM roles WHERE id = ?', [user.admin_role_id])
      : [[]];
    const currentRole = currentRoleRows[0];
    const wasSuper = (currentRole?.is_super_admin) || (!user.admin_role_id && user.role === 'super_admin');
    const willBeSuper = newRole ? newRole.isSuperAdmin : false;
    if (!wasSuper || willBeSuper) return;

    const superRoleIds = await roleModel.findSuperAdminRoleIds();
    let explicitSupers = 0;
    if (superRoleIds.length > 0) {
      const [rows] = await pool.query(
        `SELECT COUNT(*) as cnt FROM users WHERE id != ? AND (role = 'super_admin' OR (role = 'admin' AND admin_role_id IN (?)))`,
        [user.id, superRoleIds]
      );
      explicitSupers = rows[0].cnt || 0;
    }
    const [impRows] = await pool.query(
      `SELECT COUNT(*) as cnt FROM users WHERE id != ? AND role = 'super_admin'`,
      [user.id]
    );
    const implicitSupers = impRows[0].cnt || 0;

    if (explicitSupers + implicitSupers === 0) {
      throw ApiError.badRequest('Cannot remove the last Super Admin. Assign another first.');
    }
  }
}

module.exports = new RoleService();
