const express = require('express');
const router = express.Router();
const searchController = require('../controllers/searchController');
const authenticate = require('../middleware/authenticate');

router.get('/', authenticate, searchController.searchAll);
router.get('/users', authenticate, searchController.searchUsers);
router.get('/posts', authenticate, searchController.searchPosts);
router.get('/groups', authenticate, searchController.searchGroups);

module.exports = router;
