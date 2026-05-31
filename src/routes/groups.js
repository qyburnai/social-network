const express = require('express');
const router = express.Router();
const groupController = require('../controllers/groupController');
const authenticate = require('../middleware/authenticate');

router.post('/', authenticate, groupController.createGroup);
router.get('/:groupId', authenticate, groupController.getGroup);
router.put('/:groupId', authenticate, groupController.updateGroup);
router.post('/:groupId/join', authenticate, groupController.joinGroup);
router.post('/:groupId/leave', authenticate, groupController.leaveGroup);
router.post('/:groupId/approve/:userId', authenticate, groupController.approveMember);
router.delete('/:groupId/member/:userId', authenticate, groupController.removeMember);
router.put('/:groupId/member/:userId/role', authenticate, groupController.updateMemberRole);

module.exports = router;
