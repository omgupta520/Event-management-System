const router = require('express').Router();
const { listEvents, createEvent }       = require('../controllers/eventController');
const { recordAttendance }              = require('../controllers/attendanceController');
const { validate, createEventSchema, attendanceSchema } = require('../middleware/validate');

// GET  /events           – list all upcoming events
router.get('/', listEvents);

// POST /events           – create a new event
router.post('/', validate(createEventSchema), createEvent);

// POST /events/:id/attendance – check in with booking code
router.post('/:id/attendance', validate(attendanceSchema), recordAttendance);

module.exports = router;
