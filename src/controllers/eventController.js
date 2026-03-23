const pool = require('../config/db');

/**
 * GET /events
 * Returns all upcoming events (date >= now), ordered soonest first.
 */
const listEvents = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, title, description, date, total_capacity, remaining_tickets, created_at
       FROM   events
       WHERE  date >= NOW()
       ORDER  BY date ASC`,
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /events
 * Creates a new event.
 * Body: { title, description?, date, capacity }
 */
const createEvent = async (req, res, next) => {
  try {
    const { title, description = null, date, capacity } = req.body;

    const [result] = await pool.query(
      `INSERT INTO events (title, description, date, total_capacity, remaining_tickets)
       VALUES (?, ?, ?, ?, ?)`,
      [title, description, date, capacity, capacity],
    );

    const [rows] = await pool.query('SELECT * FROM events WHERE id = ?', [result.insertId]);

    res.status(201).json({ success: true, data: rows[0] });
  } catch (err) {
    next(err);
  }
};

module.exports = { listEvents, createEvent };
