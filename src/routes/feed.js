const express = require('express');
const router = express.Router();
const feedController = require('../controllers/feedController');
const authenticate = require('../middleware/authenticate');

router.get('/', authenticate, feedController.getFeed);
router.get('/explore', authenticate, feedController.getExploreFeed);
router.get('/trending', authenticate, feedController.getTrendingPosts);

module.exports = router;
