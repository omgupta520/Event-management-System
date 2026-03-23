const router = require('express').Router();
const { createBooking, getUserBookings } = require('../controllers/bookingController');
const { validate, createBookingSchema }  = require('../middleware/validate');

// POST /bookings – book a ticket
router.post('/', validate(createBookingSchema), createBooking);

module.exports = router;
