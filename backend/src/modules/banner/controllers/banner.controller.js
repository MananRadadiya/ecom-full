const asyncHandler = require('../../../common/middleware/asyncHandler');
const bannerService = require('../services/banner.service');
const ApiResponse = require('../../../common/utils/ApiResponse');

const getAll = asyncHandler(async (req, res) => {
  const banners = await bannerService.getAll(req.query);
  ApiResponse.ok(banners).send(res);
});

const getById = asyncHandler(async (req, res) => {
  const banner = await bannerService.getById(req.params.id);
  ApiResponse.ok(banner).send(res);
});

const create = asyncHandler(async (req, res) => {
  const data = { ...req.body };
  if ('isActive' in data) {
    data.isActive = data.isActive === 'on' || data.isActive === 'true' || data.isActive === true;
  } else {
    data.isActive = false; // Checkbox unchecked in FormData
  }
  
  if (req.uploadedImage) {
    data.image = req.uploadedImage.url;
    data.imagePublicId = req.uploadedImage.publicId;
  }
  const banner = await bannerService.create(data);
  ApiResponse.created(banner, 'Banner created').send(res);
});

const update = asyncHandler(async (req, res) => {
  const data = { ...req.body };
  if ('isActive' in data) {
    data.isActive = data.isActive === 'on' || data.isActive === 'true' || data.isActive === true;
  } else {
    data.isActive = false; // Checkbox unchecked in FormData
  }

  if (req.uploadedImage) {
    data.image = req.uploadedImage.url;
    data.imagePublicId = req.uploadedImage.publicId;
  }
  const banner = await bannerService.update(req.params.id, data);
  ApiResponse.ok(banner, 'Banner updated').send(res);
});

const remove = asyncHandler(async (req, res) => {
  await bannerService.delete(req.params.id);
  ApiResponse.ok(null, 'Banner deleted').send(res);
});

const toggleActive = asyncHandler(async (req, res) => {
  const banner = await bannerService.toggleActive(req.params.id);
  ApiResponse.ok(banner, `Banner ${banner.isActive ? 'activated' : 'deactivated'}`).send(res);
});

const reorder = asyncHandler(async (req, res) => {
  const banners = await bannerService.reorder(req.body.orderedIds);
  ApiResponse.ok(banners, 'Banners reordered').send(res);
});

module.exports = { getAll, getById, create, update, remove, toggleActive, reorder };
