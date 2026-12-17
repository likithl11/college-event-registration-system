const express = require('express');
const {
  getEvents,
  getRecommendedEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
} = require('../controllers/eventController');
const { protect, optionalAuth, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

// Recommended route must come before /:id
router.get('/recommended', protect, authorize('student'), getRecommendedEvents);
router.get('/', optionalAuth, getEvents);
router.get('/:id', optionalAuth, getEventById);

router.post('/', protect, authorize('admin'), createEvent);
router.put('/:id', protect, authorize('admin'), updateEvent);
router.delete('/:id', protect, authorize('admin'), deleteEvent);

module.exports = router;
