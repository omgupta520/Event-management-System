const mysql = require('mysql2/promise');

// Create a connection pool.
// Pools reuse connections and handle reconnections automatically,
// which is far more efficient than creating a new connection per query.
const pool = mysql.createPool({
  host:               process.env.DB_HOST     || 'localhost',
  port:               Number(process.env.DB_PORT) || 3306,
  user:               process.env.DB_USER     || 'root',
  password:           process.env.DB_PASSWORD || '',
  database:           process.env.DB_NAME     || 'event_management',
  waitForConnections: true,
  connectionLimit:    10,         // max simultaneous connections
  queueLimit:         0,          // unlimited queued requests
  charset:            'utf8mb4',
});

module.exports = pool;
