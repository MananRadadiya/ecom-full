const express = require('express');
const router = express.Router();
const c = require('../controllers/question.controller');
const authenticate = require('../../../common/middleware/authenticate');

// Public: read Q&A for a product
router.get('/product/:productId', c.getProductQuestions);

// Protected
router.post('/', authenticate, c.askQuestion);                    // { productId, text }
router.post('/:id/answers', authenticate, c.answerQuestion);      // { text }
router.post('/:id/answers/:answerId/helpful', authenticate, c.voteAnswerHelpful);
router.delete('/:id', authenticate, c.deleteQuestion);

module.exports = router;
