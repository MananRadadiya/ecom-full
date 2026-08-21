const multer = require('multer');
const path = require('path');
const ApiError = require('../utils/ApiError');
const env = require('../config/env.config');
const { uploadImage, uploadImages } = require('../../modules/upload/services/cloudinary.service');

// ─── Memory storage (buffer → Cloudinary) ─────────────
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png|gif|webp/;
  const extOk = allowed.test(path.extname(file.originalname).toLowerCase());
  const mimeOk = allowed.test(file.mimetype);
  if (extOk && mimeOk) cb(null, true);
  else cb(new ApiError(400, 'Only image files (JPEG, PNG, GIF, WebP) are allowed'));
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: env.MAX_FILE_SIZE },
});

// ─── Preset middlewares ───────────────────────────────
const uploadSingle = (fieldName = 'image') => upload.single(fieldName);
const uploadMultiple = (fieldName = 'images', maxCount = 5) => upload.array(fieldName, maxCount);
const uploadFields = (fields) => upload.fields(fields);

/**
 * Middleware that uploads req.file (single) to Cloudinary
 * and attaches result to req.uploadedImage.
 * @param {string} folder — Cloudinary folder name
 */
const cloudinarySingle = (folder, fieldName = 'image') => [
  uploadSingle(fieldName),
  async (req, res, next) => {
    try {
      if (!req.file) return next();
      req.uploadedImage = await uploadImage(req.file, { folder });
      next();
    } catch (err) { next(err); }
  },
];

/**
 * Middleware that uploads req.files (multiple) to Cloudinary
 * and attaches results to req.uploadedImages.
 * @param {string} folder — Cloudinary folder name
 */
const cloudinaryMultiple = (folder, fieldName = 'images', maxCount = 5) => [
  uploadMultiple(fieldName, maxCount),
  async (req, res, next) => {
    try {
      if (!req.files?.length) return next();
      req.uploadedImages = await uploadImages(req.files, { folder });
      next();
    } catch (err) { next(err); }
  },
];

module.exports = {
  upload,
  uploadSingle,
  uploadMultiple,
  uploadFields,
  cloudinarySingle,
  cloudinaryMultiple,
};
