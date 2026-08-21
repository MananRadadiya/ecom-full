const asyncHandler = require('../../../common/middleware/asyncHandler');
const roleService = require('../services/role.service');
const ApiResponse = require('../../../common/utils/ApiResponse');

const getAll = asyncHandler(async (req, res) => {
  const roles = await roleService.getAll();
  ApiResponse.ok(roles, 'Roles retrieved').send(res);
});

// Module × action taxonomy for the permission matrix UI.
const getMatrix = asyncHandler(async (req, res) => {
  ApiResponse.ok(roleService.getMatrixOptions(), 'Permission matrix options').send(res);
});

const getById = asyncHandler(async (req, res) => {
  const role = await roleService.getById(req.params.id);
  ApiResponse.ok(role).send(res);
});

const create = asyncHandler(async (req, res) => {
  const role = await roleService.create(req.body);
  ApiResponse.created(role, 'Role created').send(res);
});

const update = asyncHandler(async (req, res) => {
  const role = await roleService.update(req.params.id, req.body);
  ApiResponse.ok(role, 'Role updated').send(res);
});

const remove = asyncHandler(async (req, res) => {
  await roleService.delete(req.params.id);
  ApiResponse.ok(null, 'Role deleted').send(res);
});

const assign = asyncHandler(async (req, res) => {
  const user = await roleService.assignToUser(req.body.userId, req.body.roleId || null);
  ApiResponse.ok(user, 'Role assigned').send(res);
});

module.exports = { getAll, getMatrix, getById, create, update, remove, assign };


