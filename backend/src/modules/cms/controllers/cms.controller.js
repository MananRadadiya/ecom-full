const asyncHandler = require('../../../common/middleware/asyncHandler');
const cmsService = require('../services/cms.service');
const ApiResponse = require('../../../common/utils/ApiResponse');

// Public: active page list (title + slug)
const getPublicPages = asyncHandler(async (req, res) => {
  const pages = await cmsService.getPublicPages();
  ApiResponse.ok(pages, 'Pages retrieved').send(res);
});

// Public: single active page by slug
const getPublicBySlug = asyncHandler(async (req, res) => {
  const page = await cmsService.getPublicBySlug(req.params.slug);
  ApiResponse.ok(page).send(res);
});

// Admin: list all
const getAll = asyncHandler(async (req, res) => {
  const pages = await cmsService.getAll(req.query);
  ApiResponse.ok(pages, 'Pages retrieved').send(res);
});

// Admin: get one
const getById = asyncHandler(async (req, res) => {
  const page = await cmsService.getById(req.params.id);
  ApiResponse.ok(page).send(res);
});

// Admin: create
const create = asyncHandler(async (req, res) => {
  const page = await cmsService.create(req.body);
  ApiResponse.created(page, 'Page created').send(res);
});

// Admin: update
const update = asyncHandler(async (req, res) => {
  const page = await cmsService.update(req.params.id, req.body);
  ApiResponse.ok(page, 'Page updated').send(res);
});

// Admin: delete
const remove = asyncHandler(async (req, res) => {
  await cmsService.delete(req.params.id);
  ApiResponse.ok(null, 'Page deleted').send(res);
});

// Admin: toggle active
const toggleActive = asyncHandler(async (req, res) => {
  const page = await cmsService.toggleActive(req.params.id);
  ApiResponse.ok(page, `Page ${page.isActive ? 'activated' : 'deactivated'}`).send(res);
});

module.exports = {
  getPublicPages, getPublicBySlug,
  getAll, getById, create, update, remove, toggleActive,
};