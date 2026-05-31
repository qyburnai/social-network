const express = require('express');
const router = express.Router();
const friendController = require('../controllers/friendController');
const authenticate = require('../middleware/authenticate');

router.post('/request/:userId', authenticate, friendController.sendFriendRequest);
router.post('/accept/:userId', authenticate, friendController.acceptFriendRequest);
router.post('/reject/:userId', authenticate, friendController.rejectFriendRequest);
router.delete('/:userId', authenticate, friendController.removeFriend);
router.get('/:userId', authenticate, friendController.getFriends);
router.get('/requests/pending', authenticate, friendController.getFriendRequests);
router.post('/follow/:userId', authenticate, friendController.followUser);
router.delete('/follow/:userId', authenticate, friendController.unfollowUser);

module.exports = router;
