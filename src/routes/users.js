const router = require('express').Router();
const { getUserBookings } = require('../controllers/bookingController');

// GET /users/:id/bookings – get all bookings for a user
router.get('/:id/bookings', getUserBookings);

module.exports = router;
