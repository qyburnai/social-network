const express = require('express');
const router = express.Router();
const commentController = require('../controllers/commentController');
const authenticate = require('../middleware/authenticate');

router.post('/post/:postId', authenticate, commentController.createComment);
router.get('/post/:postId', authenticate, commentController.getComments);
router.put('/:commentId', authenticate, commentController.updateComment);
router.delete('/:commentId', authenticate, commentController.deleteComment);
router.post('/:commentId/like', authenticate, commentController.likeComment);

module.exports = router;
