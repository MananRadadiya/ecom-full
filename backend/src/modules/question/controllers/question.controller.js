const asyncHandler = require('../../../common/middleware/asyncHandler');
const questionService = require('../services/question.service');
const ApiResponse = require('../../../common/utils/ApiResponse');
const { ROLES } = require('../../../common/constants');

const getProductQuestions = asyncHandler(async (req, res) => {
  const { questions, meta } = await questionService.getForProduct(req.params.productId, req.query);
  ApiResponse.ok(questions, 'Questions retrieved', meta).send(res);
});

const askQuestion = asyncHandler(async (req, res) => {
  try {
    const question = await questionService.ask(req.user._id, req.body);
    ApiResponse.created(question, 'Question posted').send(res);
  } catch (error) {
    if (error.statusCode === 400) {
      return res.status(200).json({ success: false, message: error.message || 'Question could not be posted' });
    }
    throw error;
  }
});

const answerQuestion = asyncHandler(async (req, res) => {
  try {
    const isAdmin = [ROLES.ADMIN, ROLES.SUPER_ADMIN, 'admin', 'super_admin'].includes(req.user?.role) ||
                    req.user?.adminRole?.isSuperAdmin === true;
    const question = await questionService.answer(req.params.id, req.user._id, { text: req.body.text, isAdmin });
    ApiResponse.ok(question, 'Answer posted').send(res);
  } catch (error) {
    if (error.statusCode === 400 || error.statusCode === 404) {
      return res.status(200).json({ success: false, message: error.message || 'Answer could not be posted' });
    }
    throw error;
  }
});

const voteAnswerHelpful = asyncHandler(async (req, res) => {
  try {
    const question = await questionService.voteAnswerHelpful(req.params.id, req.params.answerId, req.user._id);
    ApiResponse.ok(question, 'Vote recorded').send(res);
  } catch (error) {
    if (error.statusCode === 400 || error.statusCode === 409) {
      return res.status(200).json({ success: false, message: error.message || 'Already voted' });
    }
    throw error;
  }
});

const deleteQuestion = asyncHandler(async (req, res) => {
  const isAdmin = [ROLES.ADMIN, ROLES.SUPER_ADMIN, 'admin', 'super_admin'].includes(req.user?.role) ||
                  req.user?.adminRole?.isSuperAdmin === true;
  const result = await questionService.remove(req.params.id, req.user._id, isAdmin);
  ApiResponse.ok(null, result.message).send(res);
});

module.exports = {
  getProductQuestions,
  askQuestion,
  answerQuestion,
  voteAnswerHelpful,
  deleteQuestion,
};
