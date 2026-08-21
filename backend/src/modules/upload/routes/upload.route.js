const express = require('express');
const router = express.Router();
const asyncHandler = require('../../../common/middleware/asyncHandler');
const authenticate = require('../../../common/middleware/authenticate');
const authorize = require('../../../common/middleware/authorize');
const { cloudinarySingle, cloudinaryMultiple } = require('../../../common/middleware/upload');
const ApiResponse = require('../../../common/utils/ApiResponse');
const { deleteImage } = require('../services/cloudinary.service');
const { ROLES } = require('../../../common/constants');
const admin = [authenticate, authorize(ROLES.ADMIN)];

// Upload single image → returns { url, publicId }
router.post('/single/:folder',
  ...admin,
  ...cloudinarySingle('general'),
  asyncHandler(async (req, res) => {
    if (!req.uploadedImage) {
      return ApiResponse.badRequest('No image file provided').send(res);
    }
    ApiResponse.created(req.uploadedImage, 'Image uploaded').send(res);
  })
);

// Upload multiple images → returns [{ url, publicId }, ...]
router.post('/multiple/:folder',
  ...admin,
  ...cloudinaryMultiple('general', 'images', 10),
  asyncHandler(async (req, res) => {
    if (!req.uploadedImages?.length) {
      return ApiResponse.badRequest('No image files provided').send(res);
    }
    ApiResponse.created(req.uploadedImages, `${req.uploadedImages.length} images uploaded`).send(res);
  })
);

// Delete image by publicId
router.delete('/',
  ...admin,
  asyncHandler(async (req, res) => {
    const { publicId } = req.body;
    if (!publicId) return ApiResponse.badRequest('publicId is required').send(res);
    await deleteImage(publicId);
    ApiResponse.ok(null, 'Image deleted').send(res);
  })
);

module.exports = router;
