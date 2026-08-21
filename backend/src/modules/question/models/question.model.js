/**
 * Question Model — MySQL (Product Q&A)
 */
const pool = require('../../../common/config/db.config');
const { resolvePagination, buildPaginationMeta } = require('../../../common/utils/pagination');

class QuestionModel {
  _shapeQuestion(row, answers = []) {
    if (!row) return null;
    return {
      _id: row.id, id: row.id,
      product: row.product_id,
      user: { _id: row.user_id, id: row.user_id, name: row.user_name, avatar: row.user_avatar || null },
      text: row.text,
      status: row.status,
      answers: answers.map(a => this._shapeAnswer(a)),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  _shapeAnswer(row) {
    if (!row) return null;
    return {
      _id: row.id, id: row.id,
      questionId: row.question_id,
      user: { _id: row.user_id, id: row.user_id, name: row.user_name, avatar: row.user_avatar || null },
      isSeller: !!row.is_seller,
      text: row.text,
      helpfulVotes: Number(row.helpful_votes),
      createdAt: row.created_at,
    };
  }

  async _attachAnswers(questions) {
    if (!questions.length) return questions;
    const ids = questions.map(q => q.id);
    const [answers] = await pool.query(
      `SELECT qa.*, u.name AS user_name, u.avatar AS user_avatar
       FROM question_answers qa
       LEFT JOIN users u ON qa.user_id = u.id
       WHERE qa.question_id IN (?) ORDER BY qa.created_at ASC`, [ids]
    );
    const ansMap = {};
    answers.forEach(a => {
      if (!ansMap[a.question_id]) ansMap[a.question_id] = [];
      ansMap[a.question_id].push(a);
    });
    return questions.map(q => ({ ...q, _rawAnswers: ansMap[q.id] || [] }));
  }

  async getForProduct(productId, query = {}) {
    const { page, limit, offset } = resolvePagination(query);
    const [rows] = await pool.query(
      `SELECT pq.*, u.name AS user_name, u.avatar AS user_avatar
       FROM product_questions pq
       LEFT JOIN users u ON pq.user_id = u.id
       WHERE pq.product_id = ? AND pq.status = 'published'
       ORDER BY pq.created_at DESC LIMIT ? OFFSET ?`,
      [productId, limit, offset]
    );
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) as total FROM product_questions WHERE product_id = ? AND status = 'published'`, [productId]
    );
    const withAnswers = await this._attachAnswers(rows);
    return {
      questions: withAnswers.map(r => this._shapeQuestion(r, r._rawAnswers || [])),
      meta: buildPaginationMeta(total, page, limit),
    };
  }

  async findById(id) {
    const [rows] = await pool.query(
      `SELECT pq.*, u.name AS user_name FROM product_questions pq
       LEFT JOIN users u ON pq.user_id = u.id WHERE pq.id = ?`, [id]
    );
    if (!rows[0]) return null;
    const [answers] = await pool.query(
      `SELECT qa.*, u.name AS user_name FROM question_answers qa
       LEFT JOIN users u ON qa.user_id = u.id WHERE qa.question_id = ? ORDER BY qa.created_at ASC`, [id]
    );
    return this._shapeQuestion(rows[0], answers);
  }

  async create({ productId, userId, text }) {
    const [result] = await pool.query(
      'INSERT INTO product_questions (product_id, user_id, text) VALUES (?, ?, ?)',
      [productId, userId, text.trim()]
    );
    return this.findById(result.insertId);
  }

  async addAnswer(questionId, { userId, text, isAdmin = false }) {
    await pool.query(
      'INSERT INTO question_answers (question_id, user_id, text, is_seller) VALUES (?, ?, ?, ?)',
      [questionId, userId, text.trim(), isAdmin ? 1 : 0]
    );
    return this.findById(questionId);
  }

  async toggleAnswerHelpful(questionId, answerId, userId) {
    const [rows] = await pool.query(
      'SELECT 1 FROM answer_helpful_votes WHERE answer_id = ? AND user_id = ?', [answerId, userId]
    );
    if (rows.length > 0) {
      await pool.query('DELETE FROM answer_helpful_votes WHERE answer_id = ? AND user_id = ?', [answerId, userId]);
      await pool.query('UPDATE question_answers SET helpful_votes = GREATEST(0, helpful_votes - 1) WHERE id = ?', [answerId]);
    } else {
      await pool.query('INSERT INTO answer_helpful_votes (answer_id, user_id) VALUES (?, ?)', [answerId, userId]);
      await pool.query('UPDATE question_answers SET helpful_votes = helpful_votes + 1 WHERE id = ?', [answerId]);
    }
    return this.findById(questionId);
  }

  async delete(id) {
    await pool.query('DELETE FROM product_questions WHERE id = ?', [id]);
  }
}

module.exports = new QuestionModel();
