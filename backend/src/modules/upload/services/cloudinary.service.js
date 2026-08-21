const cloudinary = require('cloudinary').v2;
const env = require('../../../common/config/env.config');
const ApiError = require('../../../common/utils/ApiError');

// ─── Configure Cloudinary ─────────────────────────────
cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key:    env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
});

/**
 * Upload a single image buffer or base64 string to Cloudinary.
 * @param {Buffer|string} file — Buffer from multer or a base64/data URI string
 * @param {object}   opts
 * @param {string}   opts.folder   — Cloudinary folder, e.g. 'products', 'brands'
 * @param {number}   [opts.width]  — Resize width
 * @param {number}   [opts.height] — Resize height
 * @param {string}   [opts.publicId] — Custom public_id (auto-generated if omitted)
 * @returns {Promise<{ url: string, publicId: string, width: number, height: number }>}
 */
async function uploadImage(file, { folder = 'general', width, height, publicId } = {}) {
  try {
    const transformations = [];
    if (width || height) {
      transformations.push({
        width: width || undefined,
        height: height || undefined,
        crop: 'limit',
        quality: 'auto',
        fetch_format: 'auto',
      });
    } else {
      transformations.push({ quality: 'auto', fetch_format: 'auto' });
    }

    const uploadOpts = {
      folder: `groceryhub/${folder}`,
      transformation: transformations,
      resource_type: 'image',
    };
    if (publicId) uploadOpts.public_id = publicId;

    // Accept Buffer (from multer memory storage) or string (base64 / URL)
    let source;
    if (Buffer.isBuffer(file)) {
      source = `data:image/webp;base64,${file.toString('base64')}`;
    } else if (typeof file === 'string') {
      source = file;
    } else if (file?.buffer) {
      source = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
    } else {
      throw new Error('Invalid file input');
    }

    const result = await cloudinary.uploader.upload(source, uploadOpts);

    return {
      url: result.secure_url,
      publicId: result.public_id,
      width: result.width,
      height: result.height,
    };
  } catch (error) {
    console.error('Cloudinary upload error:', error);
    throw ApiError.internal('Image upload failed. Please try again.');
  }
}

/**
 * Upload multiple images.
 * @param {Array<Buffer|string|object>} files
 * @param {object} opts — Same as uploadImage opts
 * @returns {Promise<Array<{ url: string, publicId: string }>>}
 */
async function uploadImages(files, opts = {}) {
  return Promise.all(files.map((file) => uploadImage(file, opts)));
}

/**
 * Delete a single image by its public_id.
 * @param {string} publicId
 */
async function deleteImage(publicId) {
  if (!publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    console.error('Cloudinary delete error:', error);
  }
}

/**
 * Delete multiple images.
 * @param {string[]} publicIds
 */
async function deleteImages(publicIds) {
  if (!publicIds?.length) return;
  try {
    await cloudinary.api.delete_resources(publicIds);
  } catch (error) {
    console.error('Cloudinary bulk delete error:', error);
  }
}

module.exports = {
  cloudinary,
  uploadImage,
  uploadImages,
  deleteImage,
  deleteImages,
};
