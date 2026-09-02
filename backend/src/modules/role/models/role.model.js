/**
 * Role Model — MySQL (RBAC roles + permissions)
 */
const pool = require('../../../common/config/db.config');

class RoleModel {
  _shape(row, permissions = [], userCount = 0) {
    if (!row) return null;
    return {
      _id: row.id,
      id: row.id,
      name: row.name,
      description: row.description || '',
      isSuperAdmin: !!row.is_super_admin,
      isSystem: !!row.is_system,
      userCount: Number(userCount || 0),
      permissions: permissions.map(p => ({
        module: p.module,
        actions: typeof p.actions === 'string' ? JSON.parse(p.actions) : p.actions,
      })),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      // can() method for permission checks
      can(module, action) {
        if (this.isSuperAdmin) return true;
        const entry = this.permissions.find(p => p.module === module);
        return !!(entry && entry.actions.includes(action));
      },
    };
  }

  async findAll() {
    const [roles] = await pool.query('SELECT * FROM roles ORDER BY is_system DESC, name ASC');
    const shaped = [];
    for (const row of roles) {
      const [perms] = await pool.query('SELECT * FROM role_permissions WHERE role_id = ?', [row.id]);
      const [cntRows] = await pool.query('SELECT COUNT(*) as cnt FROM users WHERE admin_role_id = ?', [row.id]);
      let count = cntRows[0]?.cnt || 0;
      if (row.is_super_admin) {
        const [superCnt] = await pool.query("SELECT COUNT(*) as cnt FROM users WHERE role = 'super_admin' OR (role = 'admin' AND (admin_role_id = ? OR admin_role_id IS NULL))", [row.id]);
        count = superCnt[0]?.cnt || count;
      }
      shaped.push(this._shape(row, perms, count));
    }
    return shaped;
  }

  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM roles WHERE id = ?', [id]);
    if (!rows[0]) return null;
    const [perms] = await pool.query('SELECT * FROM role_permissions WHERE role_id = ?', [id]);
    const [cntRows] = await pool.query('SELECT COUNT(*) as cnt FROM users WHERE admin_role_id = ?', [id]);
    return this._shape(rows[0], perms, cntRows[0]?.cnt || 0);
  }

  async findByName(name) {
    const [rows] = await pool.query('SELECT * FROM roles WHERE name = ?', [name]);
    if (!rows[0]) return null;
    return this._shape(rows[0], []);
  }

  async create({ name, description, permissions = [] }) {
    const [result] = await pool.query(
      'INSERT INTO roles (name, description, is_super_admin, is_system) VALUES (?, ?, 0, 0)',
      [name.trim(), description || null]
    );
    const roleId = result.insertId;
    await this._syncPermissions(roleId, permissions);
    return this.findById(roleId);
  }

  async update(id, { name, description, permissions }) {
    const fields = [];
    const values = [];
    if (name !== undefined) { fields.push('name = ?'); values.push(name.trim()); }
    if (description !== undefined) { fields.push('description = ?'); values.push(description); }
    if (fields.length > 0) {
      values.push(id);
      await pool.query(`UPDATE roles SET ${fields.join(', ')} WHERE id = ?`, values);
    }
    if (permissions !== undefined) {
      await this._syncPermissions(id, permissions);
    }
    return this.findById(id);
  }

  async delete(id) {
    await pool.query('DELETE FROM roles WHERE id = ?', [id]);
  }

  async _syncPermissions(roleId, permissions) {
    await pool.query('DELETE FROM role_permissions WHERE role_id = ?', [roleId]);
    for (const perm of permissions) {
      if (!perm.module || !perm.actions?.length) continue;
      await pool.query(
        'INSERT INTO role_permissions (role_id, module, actions) VALUES (?, ?, ?)',
        [roleId, perm.module, JSON.stringify(perm.actions)]
      );
    }
  }

  async countUsersWithRole(roleId) {
    const [rows] = await pool.query('SELECT COUNT(*) as cnt FROM users WHERE admin_role_id = ?', [roleId]);
    return rows[0].cnt || 0;
  }

  async findSuperAdminRoleIds() {
    const [rows] = await pool.query('SELECT id FROM roles WHERE is_super_admin = 1');
    return rows.map(r => r.id);
  }

  async getStaffUsers() {
    const [rows] = await pool.query(`
      SELECT u.id, u.name, u.email, u.mobile, u.role, u.status, u.admin_role_id, u.created_at,
             r.name as role_name, r.is_super_admin, r.is_system
      FROM users u
      LEFT JOIN roles r ON u.admin_role_id = r.id
      WHERE u.role IN ('admin', 'super_admin')
      ORDER BY u.id ASC
    `);
    return rows.map(r => ({
      id: r.id,
      _id: r.id,
      name: r.name,
      email: r.email,
      mobile: r.mobile,
      role: r.role,
      status: r.status,
      adminRoleId: r.admin_role_id,
      roleName: r.role === 'super_admin' && !r.role_name ? 'Super Admin' : (r.role_name || 'Administrator'),
      isSuperAdmin: !!r.is_super_admin || r.role === 'super_admin',
      isSystem: !!r.is_system,
      createdAt: r.created_at,
    }));
  }
}

module.exports = new RoleModel();
