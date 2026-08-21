/**
 * Generate a URL-friendly slug from a string.
 * @param {string} str
 * @returns {string}
 */
const slugify = (str) =>
  str
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')   // remove non-word chars
    .replace(/[\s_-]+/g, '-')   // spaces/underscores to hyphens
    .replace(/^-+|-+$/g, '');   // trim leading/trailing hyphens

/**
 * Generate a unique slug by appending a timestamp suffix if needed.
 * @param {string} base - base string to slugify
 * @param {Function} existsFn - async fn(slug) => boolean
 * @returns {Promise<string>}
 */
const generateUniqueSlug = async (base, existsFn) => {
  let slug = slugify(base);
  let suffix = 0;
  let candidate = slug;

  while (await existsFn(candidate)) {
    suffix += 1;
    candidate = `${slug}-${suffix}`;
  }

  return candidate;
};

module.exports = { slugify, generateUniqueSlug };
