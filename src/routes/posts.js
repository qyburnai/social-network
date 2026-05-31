const express = require('express');
const router = express.Router();
const postController = require('../controllers/postController');
const authenticate = require('../middleware/authenticate');

router.post('/', authenticate, postController.createPost);
router.get('/:postId', authenticate, postController.getPost);
router.put('/:postId', authenticate, postController.updatePost);
router.delete('/:postId', authenticate, postController.deletePost);
router.post('/:postId/like', authenticate, postController.likePost);
router.post('/:postId/share', authenticate, postController.sharePost);
router.get('/user/:userId', authenticate, postController.getUserPosts);
router.put('/:postId/pin', authenticate, postController.pinPost);
router.put('/:postId/archive', authenticate, postController.archivePost);

module.exports = router;
