const Joi = require('joi');

/**
 * Returns an Express middleware that validates req.body against a Joi schema.
 * On failure it immediately sends a 400 with a descriptive message.
 */
const validate = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, { abortEarly: false, stripUnknown: true });
  if (error) {
    const messages = error.details.map((d) => d.message);
    return res.status(400).json({ success: false, error: 'Validation failed', details: messages });
  }
  req.body = value; // use the sanitised/coerced value going forward
  next();
};

// ── Schemas ─────────────────────────────────────────────────────────────────

const createEventSchema = Joi.object({
  title:       Joi.string().min(2).max(255).required(),
  description: Joi.string().max(5000).optional().allow(''),
  date:        Joi.date().iso().greater('now').required()
                 .messages({ 'date.greater': '"date" must be a future date' }),
  capacity:    Joi.number().integer().min(1).required(),
});

const createBookingSchema = Joi.object({
  user_id:  Joi.number().integer().positive().required(),
  event_id: Joi.number().integer().positive().required(),
});

const attendanceSchema = Joi.object({
  booking_code: Joi.string().uuid({ version: 'uuidv4' }).required(),
});

module.exports = { validate, createEventSchema, createBookingSchema, attendanceSchema };
