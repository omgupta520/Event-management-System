const pool = require('../config/db');

/**
 * POST /events/:id/attendance
 * Checks in a user using their booking_code and returns how many
 * tickets have been booked for this event.
 *
 * Body: { booking_code }
 */
const recordAttendance = async (req, res, next) => {
  const eventId    = Number(req.params.id);
  const { booking_code } = req.body;

  if (!Number.isInteger(eventId) || eventId <= 0) {
    return res.status(400).json({ success: false, error: 'Invalid event ID.' });
  }

  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    // ── 1. Validate booking code belongs to this event ────────────────────
    const [bookings] = await conn.query(
      `SELECT b.id, b.user_id, b.event_id, b.booking_date,
              u.name AS user_name, u.email AS user_email
       FROM   bookings b
       JOIN   users    u ON u.id = b.user_id
       WHERE  b.booking_code = ? AND b.event_id = ?
       FOR UPDATE`,
      [booking_code, eventId],
    );

    if (bookings.length === 0) {
      await conn.rollback();
      return res.status(404).json({
        success: false,
        error: 'Invalid booking code or this code does not belong to this event.',
      });
    }

    const booking = bookings[0];

    // ── 2. Check for duplicate check-in ───────────────────────────────────
    const [existing] = await conn.query(
      'SELECT id, entry_time FROM event_attendance WHERE booking_id = ?',
      [booking.id],
    );

    if (existing.length > 0) {
      await conn.rollback();
      return res.status(409).json({
        success: false,
        error: `This ticket was already checked in at ${existing[0].entry_time}.`,
      });
    }

    // ── 3. Record attendance ──────────────────────────────────────────────
    await conn.query(
      'INSERT INTO event_attendance (booking_id, user_id, event_id) VALUES (?, ?, ?)',
      [booking.id, booking.user_id, eventId],
    );

    // ── 4. Count total bookings for this event ────────────────────────────
    const [[{ total_bookings }]] = await conn.query(
      'SELECT COUNT(*) AS total_bookings FROM bookings WHERE event_id = ?',
      [eventId],
    );

    // ── 5. Count total check-ins for this event ───────────────────────────
    const [[{ total_checked_in }]] = await conn.query(
      'SELECT COUNT(*) AS total_checked_in FROM event_attendance WHERE event_id = ?',
      [eventId],
    );

    await conn.commit();

    res.status(201).json({
      success: true,
      data: {
        message:          'Check-in successful.',
        attendee:         { name: booking.user_name, email: booking.user_email },
        event_id:         eventId,
        booking_id:       booking.id,
        entry_time:       new Date().toISOString(),
        total_bookings,   // how many tickets have been booked in total
        total_checked_in, // how many have physically checked in
      },
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
};

module.exports = { recordAttendance };
