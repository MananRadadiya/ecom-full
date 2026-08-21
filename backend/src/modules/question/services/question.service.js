/**
 * Question Service — MySQL
 */
const questionModel = require('../models/question.model');
const ApiError = require('../../../common/utils/ApiError');

class QuestionService {
  async getForProduct(productId, query = {}) {
    return questionModel.getForProduct(productId, query);
  }

  async ask(userId, { productId, text }) {
    if (!text?.trim()) throw ApiError.badRequest('Question cannot be empty');
    return questionModel.create({ productId, userId, text });
  }

  async answer(questionId, userId, { text, isAdmin = false }) {
    if (!text?.trim()) throw ApiError.badRequest('Answer cannot be empty');
    const question = await questionModel.findById(questionId);
    if (!question) throw ApiError.notFound('Question not found');
    return questionModel.addAnswer(questionId, { userId, text, isAdmin });
  }

  async voteAnswerHelpful(questionId, answerId, userId) {
    const question = await questionModel.findById(questionId);
    if (!question) throw ApiError.notFound('Question not found');
    const answer = question.answers.find(a => String(a.id) === String(answerId));
    if (!answer) throw ApiError.notFound('Answer not found');
    return questionModel.toggleAnswerHelpful(questionId, answerId, userId);
  }

  async remove(questionId, userId, isAdmin = false) {
    const question = await questionModel.findById(questionId);
    if (!question) throw ApiError.notFound('Question not found');
    if (!isAdmin && String(question.user.id) !== String(userId)) {
      throw ApiError.forbidden('Not authorized to delete this question');
    }
    await questionModel.delete(questionId);
    return { message: 'Question deleted' };
  }
}

module.exports = new QuestionService();
