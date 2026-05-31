const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const authenticate = require('../middleware/authenticate');

router.get('/search', authenticate, userController.searchUsers);
router.get('/:userId', authenticate, userController.getProfile);
router.put('/profile', authenticate, userController.updateProfile);
router.put('/avatar', authenticate, userController.updateAvatar);
router.put('/cover', authenticate, userController.updateCoverPhoto);
router.put('/privacy', authenticate, userController.updatePrivacySettings);
router.put('/notifications', authenticate, userController.updateNotificationSettings);
router.post('/block/:userId', authenticate, userController.blockUser);
router.delete('/block/:userId', authenticate, userController.unblockUser);
router.delete('/deactivate', authenticate, userController.deactivateAccount);

module.exports = router;
