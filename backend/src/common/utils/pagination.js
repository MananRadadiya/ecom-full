/**
 * Pagination utilities for list endpoints.
 *
 * Updated for MySQL — sort format changed from Mongoose objects
 * to SQL ORDER BY clauses.
 */

/**
 * Allowed sort columns (whitelist to prevent SQL injection).
 * Add more columns here as new tables/features are added.
 */
const ALLOWED_SORT_COLUMNS = new Set([
  'created_at', 'updated_at', 'name', 'price', 'mrp', 'stock',
  'sort_order', 'average_rating', 'total_reviews', 'discount_percent',
  'email', 'status', 'code', 'title', 'slug', 'id',
]);

/**
 * Resolve pagination parameters from query string.
 * @param {object} query - Express req.query
 * @param {object} [defaults] - Default values
 * @returns {{ page: number, limit: number, offset: number, orderBy: string }}
 */
const resolvePagination = (query, defaults = {}) => {
  const page = Math.max(1, parseInt(query.page, 10) || defaults.page || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || defaults.limit || 20));
  const offset = (page - 1) * limit;

  // Parse sort: "price" = ascending, "-price" = descending
  // Multiple fields: "-price,name" → ORDER BY price DESC, name ASC
  let orderBy = '';
  if (query.sort) {
    const parts = query.sort.split(',').map((field) => {
      const desc = field.startsWith('-');
      const col = desc ? field.substring(1) : field;

      // Whitelist check — ignore unknown columns to prevent SQL injection
      if (!ALLOWED_SORT_COLUMNS.has(col)) return null;

      return `${col} ${desc ? 'DESC' : 'ASC'}`;
    }).filter(Boolean);

    orderBy = parts.length > 0 ? parts.join(', ') : '';
  }

  // Fallback sort
  if (!orderBy) {
    orderBy = defaults.orderBy || 'created_at DESC';
  }

  return { page, limit, offset, orderBy };
};

/**
 * Build pagination metadata for response.
 * @param {number} totalItems - Total number of items
 * @param {number} page - Current page
 * @param {number} limit - Items per page
 * @returns {object} Pagination metadata
 */
const buildPaginationMeta = (totalItems, page, limit) => {
  const totalPages = Math.ceil(totalItems / limit);

  return {
    currentPage: page,
    totalPages,
    totalItems,
    itemsPerPage: limit,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
};

module.exports = { resolvePagination, buildPaginationMeta, ALLOWED_SORT_COLUMNS };
