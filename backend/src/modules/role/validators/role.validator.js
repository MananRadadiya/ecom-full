const { z } = require('zod');
const { ALL_MODULES, ALL_ACTIONS } = require('../../../common/constants/permissions');

const objectId = z.coerce.number().int().positive('Invalid id');

const permissionEntry = z.object({
  module: z.enum(ALL_MODULES),
  actions: z.array(z.enum(ALL_ACTIONS)).default([]),
});

const createRoleSchema = z.object({
  name: z.string().min(2, 'Role name is required').max(60),
  description: z.string().max(200).optional(),
  permissions: z.array(permissionEntry).optional().default([]),
});

const updateRoleSchema = z.object({
  name: z.string().min(2).max(60).optional(),
  description: z.string().max(200).optional(),
  permissions: z.array(permissionEntry).optional(),
});

const assignRoleSchema = z.object({
  userId: objectId,
  roleId: objectId.nullable().optional(), // null clears the admin role
});

module.exports = { createRoleSchema, updateRoleSchema, assignRoleSchema };


