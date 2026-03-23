require('dotenv').config();

const express      = require('express');
const morgan       = require('morgan');
const YAML         = require('yamljs');
const swaggerUi    = require('swagger-ui-express');
const path         = require('path');

const eventRoutes   = require('./routes/events');
const bookingRoutes = require('./routes/bookings');
const userRoutes    = require('./routes/users');
const errorHandler  = require('./middleware/errorHandler');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ───────────────────────────────────────────────────────────────
app.use(express.json());
app.use(morgan('dev')); // HTTP request logger 

// ── Swagger UI ───────────────────────────────────────────────────────────────
const swaggerDoc = YAML.load(path.join(__dirname, '../docs/swagger.yaml'));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDoc)); 
  
// ── Routes ───────────────────────────────────────────────────────────────────
app.use('/events',   eventRoutes);
app.use('/bookings', bookingRoutes);
app.use('/users',    userRoutes);

// Health-check – useful for Docker / deployment monitoring
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404 handler for unknown routes
app.use((req, res) => {
  res.status(404).json({ success: false, error: `Route ${req.method} ${req.path} not found.` });
});

// ── Centralised error handler (must be last) ──────────────────────────────────
app.use(errorHandler);

// ── Start ─────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🚀 Event Management API running on http://localhost:${PORT}`);
  console.log(`📄 Swagger docs at        http://localhost:${PORT}/api-docs`);
});

module.exports = app; // exported for testing
