/**
 * Report Service — MySQL
 * Pure SQL aggregations replacing MongoDB aggregation pipelines.
 */
const pool = require('../../../common/config/db.config');
const productRepository = require('../../product/models/product.model');
const inventoryService = require('../../inventory/services/inventory.service');
const { ORDER_STATUS } = require('../../../common/constants');

const EXCLUDED_STATUSES = [ORDER_STATUS.CANCELLED, ORDER_STATUS.RETURNED, ORDER_STATUS.REFUNDED];
const EXCLUDED_PAYMENT = ['failed', 'refunded'];
const excludedStatusList = EXCLUDED_STATUSES.map(s => `'${s}'`).join(',');
const excludedPaymentList = EXCLUDED_PAYMENT.map(s => `'${s}'`).join(',');

const dateFormat = (period) => {
  if (period === 'yearly') return '%Y';
  if (period === 'monthly') return '%Y-%m';
  if (period === 'weekly') return '%x-W%v';
  return '%Y-%m-%d';
};

const buildDateCondition = (from, to, col = 'o.created_at', period = null) => {
  const parts = [];
  const vals = [];
  if (from) { parts.push(`${col} >= ?`); vals.push(from); }
  if (to) { parts.push(`${col} <= ?`); vals.push(to); }
  return { clause: parts.join(' AND '), vals };
};

class ReportService {
  async salesReport({ period = 'daily', from, to }) {
    const fmt = dateFormat(period);
    const dateFilter = buildDateCondition(from, to, 'o.created_at', period);
    const datePart = dateFilter.clause ? `AND ${dateFilter.clause}` : '';

    const [rows] = await pool.query(
      `SELECT
         DATE_FORMAT(o.created_at, '${fmt}') AS period,
         SUM(o.total) AS revenue,
         COUNT(*) AS orders,
         SUM((SELECT SUM(oi.quantity) FROM order_items oi WHERE oi.order_id = o.id)) AS items_sold,
         SUM(o.coupon_discount + o.discount) AS discount
       FROM orders o
       WHERE o.status NOT IN (${excludedStatusList})
         AND o.payment_status NOT IN (${excludedPaymentList})
         ${datePart}
       GROUP BY DATE_FORMAT(o.created_at, '${fmt}')
       ORDER BY period ASC`,
      dateFilter.vals
    );

    const result = rows.map(r => ({
      period: r.period,
      revenue: Number(r.revenue) || 0,
      orders: Number(r.orders) || 0,
      itemsSold: Number(r.items_sold) || 0,
      discount: Number(r.discount) || 0,
    }));

    const totals = result.reduce(
      (acc, r) => { acc.revenue += r.revenue; acc.orders += r.orders; acc.itemsSold += r.itemsSold; return acc; },
      { revenue: 0, orders: 0, itemsSold: 0 }
    );
    totals.avgOrderValue = totals.orders ? Math.round((totals.revenue / totals.orders) * 100) / 100 : 0;

    return { period, rows: result, totals };
  }

  async productReport({ metric = 'quantity', limit = 10, from, to }) {
    const sortField = metric === 'revenue' ? 'revenue' : 'quantity';
    const dateFilter = buildDateCondition(from, to);
    const datePart = dateFilter.clause ? `AND ${dateFilter.clause}` : '';
    const cap = Math.min(50, Math.max(1, limit));

    const [rows] = await pool.query(
      `SELECT
         oi.product_id,
         p.name, p.slug, p.thumbnail,
         SUM(oi.quantity) AS quantity,
         SUM(oi.price * oi.quantity) AS revenue
       FROM order_items oi
       JOIN orders o ON oi.order_id = o.id
       LEFT JOIN products p ON oi.product_id = p.id
       WHERE o.status NOT IN (${excludedStatusList})
         AND o.payment_status NOT IN (${excludedPaymentList})
         ${datePart}
       GROUP BY oi.product_id, p.name, p.slug, p.thumbnail
       ORDER BY ${sortField} DESC
       LIMIT ?`,
      [...dateFilter.vals, cap]
    );

    return {
      metric,
      rows: rows.map(r => ({
        productId: r.product_id,
        name: r.name || '(Deleted product)',
        slug: r.slug || null,
        thumbnail: r.thumbnail || null,
        deleted: !r.name,
        quantity: Number(r.quantity),
        revenue: Number(r.revenue),
      })),
    };
  }

  async categoryReport({ from, to, limit = 20 }) {
    const dateFilter = buildDateCondition(from, to);
    const datePart = dateFilter.clause ? `AND ${dateFilter.clause}` : '';
    const cap = Math.min(50, Math.max(1, limit));

    const [[{ total_revenue }]] = await pool.query(
      `SELECT SUM(oi.price * oi.quantity) as total_revenue 
       FROM order_items oi
       JOIN orders o ON oi.order_id = o.id
       WHERE o.status NOT IN (${excludedStatusList}) 
         AND o.payment_status NOT IN (${excludedPaymentList})
         ${datePart}`,
      dateFilter.vals
    );
    const totalRevenue = Number(total_revenue) || 0;

    const [rows] = await pool.query(
      `SELECT
         p.category_id,
         c.name,
         COUNT(DISTINCT o.id) AS orders,
         SUM(oi.quantity) AS quantity,
         SUM(oi.price * oi.quantity) AS revenue
       FROM order_items oi
       JOIN orders o ON oi.order_id = o.id
       JOIN products p ON oi.product_id = p.id
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE o.status NOT IN (${excludedStatusList})
         AND o.payment_status NOT IN (${excludedPaymentList})
         ${datePart}
       GROUP BY p.category_id, c.name
       ORDER BY revenue DESC
       LIMIT ?`,
      [...dateFilter.vals, cap]
    );

    return {
      rows: rows.map(r => {
        const rev = Number(r.revenue);
        return {
          categoryId: r.category_id,
          name: r.name || 'Uncategorized / Deleted',
          orders: Number(r.orders),
          quantity: Number(r.quantity),
          revenue: rev,
          percentage: totalRevenue > 0 ? Math.round((rev / totalRevenue) * 100) : 0
        };
      }),
    };
  }

  async orderReport({ from, to }) {
    const dateFilter = buildDateCondition(from, to);
    const datePart = dateFilter.clause ? `WHERE ${dateFilter.clause}` : '';

    const [grouped] = await pool.query(
      `SELECT status, COUNT(*) as count FROM orders o ${datePart} GROUP BY status`,
      dateFilter.vals
    );

    const counts = {};
    Object.values(ORDER_STATUS).forEach(s => { counts[s] = 0; });
    grouped.forEach(g => { if (g.status) counts[g.status] = Number(g.count); });
    const total = Object.values(counts).reduce((a, b) => a + b, 0);

    return { counts, total };
  }

  async customerReport({ from, to }) {
    const dateFilter = buildDateCondition(from, to, 'u.created_at');
    const orderDateFilter = buildDateCondition(from, to, 'o.created_at');
    const whereReg = dateFilter.clause ? `AND ${dateFilter.clause}` : '';
    const whereOrder = orderDateFilter.clause ? `AND ${orderDateFilter.clause}` : '';

    const [[newCust], [totalCust], [actives]] = await Promise.all([
      pool.query(`SELECT COUNT(*) as cnt FROM users u WHERE role = 'customer' ${whereReg}`, dateFilter.vals),
      pool.query(`SELECT COUNT(*) as cnt FROM users WHERE role = 'customer'`),
      pool.query(
        `SELECT
           COUNT(DISTINCT user_orders.user_id) AS active_customers,
           SUM(CASE WHEN user_orders.order_count >= 2 THEN 1 ELSE 0 END) AS repeat_buyers
         FROM (
           SELECT user_id, COUNT(*) as order_count FROM orders o
           WHERE status NOT IN (${excludedStatusList}) ${whereOrder}
           GROUP BY user_id
         ) AS user_orders`,
        orderDateFilter.vals
      ),
    ]);

    const a = actives[0] || { active_customers: 0, repeat_buyers: 0 };
    return {
      newCustomers: Number(newCust[0].cnt),
      totalCustomers: Number(totalCust[0].cnt),
      activeCustomers: Number(a.active_customers) || 0,
      repeatBuyers: Number(a.repeat_buyers) || 0,
    };
  }

  async inventoryReport({ limit = 50, expiringDays = 30 } = {}) {
    // Get actual counts for the dashboard (including variants)
    const [[{ totalSKUs }]] = await pool.query(`
      SELECT (
        (SELECT COUNT(*) FROM products WHERE is_active = 1 AND track_inventory = 1 AND has_variants = 0) +
        (SELECT COUNT(*) FROM product_variants pv JOIN products p ON pv.product_id = p.id WHERE p.is_active = 1 AND p.track_inventory = 1)
      ) as totalSKUs
    `);
    
    const [[{ lowStockCount }]] = await pool.query(`
      SELECT (
        (SELECT COUNT(*) FROM products WHERE is_active = 1 AND track_inventory = 1 AND has_variants = 0 AND stock > 0 AND stock <= low_stock_threshold) +
        (SELECT COUNT(*) FROM product_variants pv JOIN products p ON pv.product_id = p.id WHERE p.is_active = 1 AND p.track_inventory = 1 AND pv.stock > 0 AND pv.stock <= p.low_stock_threshold)
      ) as lowStockCount
    `);
    
    const [[{ outOfStockCount }]] = await pool.query(`
      SELECT (
        (SELECT COUNT(*) FROM products WHERE is_active = 1 AND track_inventory = 1 AND has_variants = 0 AND stock <= 0) +
        (SELECT COUNT(*) FROM product_variants pv JOIN products p ON pv.product_id = p.id WHERE p.is_active = 1 AND p.track_inventory = 1 AND pv.stock <= 0)
      ) as outOfStockCount
    `);
    
    const healthyStockCount = totalSKUs - lowStockCount - outOfStockCount;

    const [lowStock, outOfStock, expiring] = await Promise.all([
      productRepository.getLowStockProducts(),
      productRepository.getOutOfStockProducts(),
      inventoryService.getExpiring({ days: expiringDays, limit }),
    ]);

    const cap = Math.min(200, Math.max(1, limit));
    return {
      totalSKUs: Number(totalSKUs),
      healthyStockCount: Math.max(0, Number(healthyStockCount)),
      lowStockCount: Number(lowStockCount),
      outOfStockCount: Number(outOfStockCount),
      lowStock: lowStock.slice(0, cap).map(p => ({ _id: p.id, name: p.name, stock: p.stock, threshold: p.low_stock_threshold })),
      outOfStock: outOfStock.slice(0, cap).map(p => ({ _id: p.id, name: p.name })),
      expiryTracked: true,
      expiringSoon: expiring,
    };
  }

  async couponReport({ from, to, limit = 50 }) {
    const dateFilter = buildDateCondition(from, to);
    const datePart = dateFilter.clause ? `AND ${dateFilter.clause}` : '';
    const cap = Math.min(100, Math.max(1, limit));

    const [rows] = await pool.query(
      `SELECT
         o.coupon_code AS code,
         COUNT(*) AS times_used,
         SUM(o.coupon_discount) AS total_discount,
         SUM(o.total) AS revenue_influenced
       FROM orders o
       WHERE o.status NOT IN (${excludedStatusList})
         AND o.payment_status NOT IN (${excludedPaymentList})
         AND o.coupon_code IS NOT NULL
         ${datePart}
       GROUP BY o.coupon_code
       ORDER BY total_discount DESC
       LIMIT ?`,
      [...dateFilter.vals, cap]
    );

    return {
      rows: rows.map(r => ({
        code: r.code,
        timesUsed: Number(r.times_used),
        totalDiscount: Number(r.total_discount),
        revenueInfluenced: Number(r.revenue_influenced),
      })),
    };
  }

  async taxReport({ period = 'monthly', from, to }) {
    const fmt = dateFormat(period);
    const dateFilter = buildDateCondition(from, to, 'o.created_at', period);
    const datePart = dateFilter.clause ? `AND ${dateFilter.clause}` : '';

    const [rows] = await pool.query(
      `SELECT
         DATE_FORMAT(o.created_at, '${fmt}') AS period,
         SUM(o.total) AS gross_collected,
         COUNT(*) AS orders
       FROM orders o
       WHERE o.status NOT IN (${excludedStatusList})
         AND o.payment_status NOT IN (${excludedPaymentList})
         ${datePart}
       GROUP BY DATE_FORMAT(o.created_at, '${fmt}')
       ORDER BY period ASC`,
      dateFilter.vals
    );

    const grossTotal = rows.reduce((a, r) => a + Number(r.gross_collected), 0);
    return {
      taxTracked: false, period,
      rows: rows.map(r => ({ period: r.period, grossCollected: Number(r.gross_collected), orders: Number(r.orders) })),
      grossTotal,
    };
  }

  async salesTrend({ from: qFrom, to: qTo } = {}) {
    let to = qTo ? new Date(qTo) : new Date();
    if (isNaN(to)) to = new Date();
    
    let from;
    if (qFrom) {
      from = new Date(qFrom);
    } else {
      // If no from date (e.g. All time), find the first order date
      const [[firstOrder]] = await pool.query('SELECT MIN(created_at) as min_date FROM orders');
      from = firstOrder?.min_date ? new Date(firstOrder.min_date) : new Date(to);
      if (!firstOrder?.min_date) from.setDate(from.getDate() - 6);
    }
    if (isNaN(from)) {
      from = new Date(to);
      from.setDate(from.getDate() - 6);
    }
    
    from.setHours(0, 0, 0, 0);
    to.setHours(23, 59, 59, 999);

    const { rows } = await this.salesReport({ period: 'daily', from, to });
    const byDay = Object.fromEntries(rows.map(r => [r.period, r]));
    const out = [];
    
    const diffTime = to.getTime() - from.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    for (let i = 0; i < diffDays; i++) {
      const d = new Date(from);
      d.setDate(from.getDate() + i);
      const key = d.toISOString().slice(0, 10);
      const row = byDay[key];
      out.push({ period: key, revenue: row?.revenue || 0, orders: row?.orders || 0 });
    }
    return out;
  }
}

module.exports = new ReportService();
