const express = require('express');
const {
  getAdminDashboard,
  getAllRegistrations,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/dashboard', getAdminDashboard);
router.get('/registrations', getAllRegistrations);

module.exports = router;
