const express = require('express');
const router = express.Router();
const messageController = require('../controllers/messageController');
const authenticate = require('../middleware/authenticate');

router.get('/conversations', authenticate, messageController.getConversations);
router.post('/conversations', authenticate, messageController.createConversation);
router.post('/conversations/:conversationId', authenticate, messageController.sendMessage);
router.get('/conversations/:conversationId', authenticate, messageController.getMessages);
router.delete('/:messageId', authenticate, messageController.deleteMessage);
router.put('/conversations/:conversationId/read', authenticate, messageController.markAsRead);
router.post('/:messageId/reaction', authenticate, messageController.addReaction);

module.exports = router;
