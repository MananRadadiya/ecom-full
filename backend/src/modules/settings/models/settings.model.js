/**
 * Settings Model — MySQL (singleton document pattern)
 */
const pool = require('../../../common/config/db.config');

class SettingsModel {
  _shape(row) {
    if (!row) return null;
    return {
      _id: row.id,
      id: row.id,
      key: row.key,
      site: {
        storeName: row.site_store_name,
        logo: row.site_logo,
        currency: row.site_currency,
        timezone: row.site_timezone,
      },
      deliveryCharge: Number(row.delivery_charge),
      freeDeliveryThreshold: Number(row.free_delivery_threshold),
      minOrderAmount: Number(row.min_order_amount),
      estimatedDeliveryTime: row.estimated_delivery_time,
      isServiceabilityEnabled: !!row.is_serviceability_enabled,
      monthlyRevenueGoal: Number(row.monthly_revenue_goal),
      aovTarget: Number(row.aov_target),
      invoice: {
        gstNumber: row.invoice_gst_number,
        invoicePrefix: row.invoice_prefix,
        invoiceFooter: row.invoice_footer || '',
      },
      contact: {
        email: row.contact_email,
        phone: row.contact_phone,
        address: row.contact_address || '',
      },
      social: {
        facebook: row.social_facebook,
        instagram: row.social_instagram,
        twitter: row.social_twitter,
        youtube: row.social_youtube,
      },
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  async findGlobal() {
    const [rows] = await pool.query('SELECT * FROM settings WHERE `key` = ?', ['global']);
    if (rows.length === 0) {
      await pool.query("INSERT INTO settings (`key`) VALUES ('global')");
      return this.findGlobal();
    }
    const settings = this._shape(rows[0]);
    // Attach slots
    const [slots] = await pool.query('SELECT * FROM delivery_slots ORDER BY sort_order ASC');
    settings.deliverySlots = slots.map(s => ({
      _id: s.id, id: s.id, label: s.label,
      startTime: s.start_time, endTime: s.end_time,
      isActive: !!s.is_active, sortOrder: s.sort_order,
    }));
    return settings;
  }

  async update(data) {
    const fields = [];
    const values = [];

    if (data.site) {
      if (data.site.storeName !== undefined) { fields.push('site_store_name = ?'); values.push(data.site.storeName); }
      if (data.site.logo !== undefined) { fields.push('site_logo = ?'); values.push(data.site.logo); }
      if (data.site.currency !== undefined) { fields.push('site_currency = ?'); values.push(data.site.currency); }
      if (data.site.timezone !== undefined) { fields.push('site_timezone = ?'); values.push(data.site.timezone); }
    }
    const flatMap = {
      deliveryCharge: 'delivery_charge',
      freeDeliveryThreshold: 'free_delivery_threshold',
      minOrderAmount: 'min_order_amount',
      estimatedDeliveryTime: 'estimated_delivery_time',
      isServiceabilityEnabled: 'is_serviceability_enabled',
      monthlyRevenueGoal: 'monthly_revenue_goal',
      aovTarget: 'aov_target',
    };
    for (const [key, col] of Object.entries(flatMap)) {
      if (data[key] !== undefined) { fields.push(`${col} = ?`); values.push(data[key]); }
    }
    if (data.invoice) {
      if (data.invoice.gstNumber !== undefined) { fields.push('invoice_gst_number = ?'); values.push(data.invoice.gstNumber); }
      if (data.invoice.invoicePrefix !== undefined) { fields.push('invoice_prefix = ?'); values.push(data.invoice.invoicePrefix); }
      if (data.invoice.invoiceFooter !== undefined) { fields.push('invoice_footer = ?'); values.push(data.invoice.invoiceFooter); }
    }
    if (data.contact) {
      if (data.contact.email !== undefined) { fields.push('contact_email = ?'); values.push(data.contact.email); }
      if (data.contact.phone !== undefined) { fields.push('contact_phone = ?'); values.push(data.contact.phone); }
      if (data.contact.address !== undefined) { fields.push('contact_address = ?'); values.push(data.contact.address); }
    }
    if (data.social) {
      if (data.social.facebook !== undefined) { fields.push('social_facebook = ?'); values.push(data.social.facebook); }
      if (data.social.instagram !== undefined) { fields.push('social_instagram = ?'); values.push(data.social.instagram); }
      if (data.social.twitter !== undefined) { fields.push('social_twitter = ?'); values.push(data.social.twitter); }
      if (data.social.youtube !== undefined) { fields.push('social_youtube = ?'); values.push(data.social.youtube); }
    }

    if (fields.length > 0) {
      values.push('global');
      await pool.query(`UPDATE settings SET ${fields.join(', ')} WHERE \`key\` = ?`, values);
    }
    return this.findGlobal();
  }

  async addSlot(slot) {
    await pool.query(
      'INSERT INTO delivery_slots (label, start_time, end_time, is_active, sort_order) VALUES (?, ?, ?, ?, ?)',
      [slot.label, slot.startTime, slot.endTime, slot.isActive !== false ? 1 : 0, slot.sortOrder || 0]
    );
    return this.findGlobal();
  }

  async updateSlot(slotId, data) {
    const fields = [];
    const values = [];
    if (data.label !== undefined) { fields.push('label = ?'); values.push(data.label); }
    if (data.startTime !== undefined) { fields.push('start_time = ?'); values.push(data.startTime); }
    if (data.endTime !== undefined) { fields.push('end_time = ?'); values.push(data.endTime); }
    if (data.isActive !== undefined) { fields.push('is_active = ?'); values.push(data.isActive ? 1 : 0); }
    if (data.sortOrder !== undefined) { fields.push('sort_order = ?'); values.push(data.sortOrder); }
    if (fields.length === 0) return this.findGlobal();
    values.push(slotId);
    const [result] = await pool.query(`UPDATE delivery_slots SET ${fields.join(', ')} WHERE id = ?`, values);
    if (result.affectedRows === 0) throw { status: 404, message: 'Delivery slot not found' };
    return this.findGlobal();
  }

  async deleteSlot(slotId) {
    const [result] = await pool.query('DELETE FROM delivery_slots WHERE id = ?', [slotId]);
    if (result.affectedRows === 0) throw { status: 404, message: 'Delivery slot not found' };
    return this.findGlobal();
  }

  async getActiveSlotById(slotId) {
    const [rows] = await pool.query('SELECT * FROM delivery_slots WHERE id = ? AND is_active = 1', [slotId]);
    if (!rows[0]) return null;
    const s = rows[0];
    return { _id: s.id, label: s.label, startTime: s.start_time, endTime: s.end_time };
  }
}

module.exports = new SettingsModel();
