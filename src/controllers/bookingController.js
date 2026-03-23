const { v4: uuidv4 } = require('uuid');
const pool = require('../config/db');

/**
 * POST /bookings
 * Books a ticket for a user.
 *
 * Race-condition safety:
 *   We use a database transaction with SELECT ... FOR UPDATE on the events row.
 *   This places an exclusive lock on that row for the duration of the
 *   transaction, preventing two concurrent requests from both reading
 *   remaining_tickets = 1 and both succeeding.
 *
 * Body: { user_id, event_id }
 */
const createBooking = async (req, res, next) => {
  const { user_id, event_id } = req.body;

  // Get a dedicated connection so we can manage the transaction manually.
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    // ── 1. Lock the event row ─────────────────────────────────────────────
    const [events] = await conn.query(
      'SELECT id, title, remaining_tickets FROM events WHERE id = ? FOR UPDATE',
      [event_id],
    );

    if (events.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, error: 'Event not found.' });
    }

    const event = events[0];

    // ── 2. Check ticket availability ──────────────────────────────────────
    if (event.remaining_tickets <= 0) {
      await conn.rollback();
      return res.status(409).json({ success: false, error: 'No tickets remaining for this event.' });
    }

    // ── 3. Verify the user exists ─────────────────────────────────────────
    const [users] = await conn.query('SELECT id FROM users WHERE id = ?', [user_id]);
    if (users.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, error: 'User not found.' });
    }

    // ── 4. Check for duplicate booking ───────────────────────────────────
    const [existing] = await conn.query(
      'SELECT id FROM bookings WHERE user_id = ? AND event_id = ?',
      [user_id, event_id],
    );
    if (existing.length > 0) {
      await conn.rollback();
      return res.status(409).json({ success: false, error: 'User has already booked this event.' });
    }

    // ── 5. Insert booking with a unique code ──────────────────────────────
    const bookingCode = uuidv4();

    const [bookingResult] = await conn.query(
      `INSERT INTO bookings (user_id, event_id, booking_code) VALUES (?, ?, ?)`,
      [user_id, event_id, bookingCode],
    );

    // ── 6. Decrement remaining_tickets atomically ─────────────────────────
    await conn.query(
      'UPDATE events SET remaining_tickets = remaining_tickets - 1 WHERE id = ?',
      [event_id],
    );

    await conn.commit();

    res.status(201).json({
      success: true,
      data: {
        booking_id:   bookingResult.insertId,
        user_id,
        event_id,
        event_title:  event.title,
        booking_code: bookingCode,
        message:      'Booking confirmed! Use your booking_code to check in at the event.',
      },
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release(); // always return the connection to the pool
  }
};

/**
 * GET /users/:id/bookings
 * Returns all bookings for a given user, including event details.
 */
const getUserBookings = async (req, res, next) => {
  try {
    const userId = Number(req.params.id);

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ success: false, error: 'Invalid user ID.' });
    }

    // Confirm user exists
    const [users] = await pool.query('SELECT id, name, email FROM users WHERE id = ?', [userId]);
    if (users.length === 0) {
      return res.status(404).json({ success: false, error: 'User not found.' });
    }

    const [bookings] = await pool.query(
      `SELECT
         b.id           AS booking_id,
         b.booking_code,
         b.booking_date,
         e.id           AS event_id,
         e.title        AS event_title,
         e.description  AS event_description,
         e.date         AS event_date,
         e.total_capacity,
         e.remaining_tickets
       FROM   bookings b
       JOIN   events   e ON e.id = b.event_id
       WHERE  b.user_id = ?
       ORDER  BY b.booking_date DESC`,
      [userId],
    );

    res.json({
      success: true,
      data: {
        user:     users[0],
        bookings,
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { createBooking, getUserBookings };
