const express = require('express');
const {
  signup,
  login,
  getMe,
  updateInterests,
} = require('../controllers/authController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/signup', signup);
router.post('/login', login);
router.get('/me', protect, getMe);
router.put('/interests', protect, authorize('student'), updateInterests);

module.exports = router;
