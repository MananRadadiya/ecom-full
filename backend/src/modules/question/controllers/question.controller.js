const asyncHandler = require('../../../common/middleware/asyncHandler');
const questionService = require('../services/question.service');
const ApiResponse = require('../../../common/utils/ApiResponse');

const getProductQuestions = asyncHandler(async (req, res) => {
  const { questions, meta } = await questionService.getForProduct(req.params.productId, req.query);
  ApiResponse.ok(questions, 'Questions retrieved', meta).send(res);
});

const askQuestion = asyncHandler(async (req, res) => {
  const question = await questionService.ask(req.user._id, req.body);
  ApiResponse.created(question, 'Question posted').send(res);
});

const answerQuestion = asyncHandler(async (req, res) => {
  const isAdmin = req.user.role === 'admin';
  const question = await questionService.answer(req.params.id, req.user._id, { text: req.body.text, isAdmin });
  ApiResponse.ok(question, 'Answer posted').send(res);
});

const voteAnswerHelpful = asyncHandler(async (req, res) => {
  const question = await questionService.voteAnswerHelpful(req.params.id, req.params.answerId, req.user._id);
  ApiResponse.ok(question, 'Vote recorded').send(res);
});

const deleteQuestion = asyncHandler(async (req, res) => {
  const isAdmin = req.user.role === 'admin';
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
