/**
 * Centralised error handler.
 * Express identifies error-handling middleware by its four arguments.
 */
const errorHandler = (err, req, res, next) => {       // eslint-disable-line no-unused-vars
  console.error('[ERROR]', err);

  // MySQL duplicate-entry (e.g. same user booking same event twice)
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ success: false, error: 'Duplicate entry – this record already exists.' });
  }

  // MySQL foreign-key violation (e.g. invalid user_id / event_id)
  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({ success: false, error: 'Referenced record does not exist.' });
  }

  const status  = err.statusCode || err.status || 500;
  const message = err.message    || 'Internal server error';

  res.status(status).json({ success: false, error: message });
};

module.exports = errorHandler;
