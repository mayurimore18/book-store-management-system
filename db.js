/**
 * MySQL connection pool for the Book Store API.
 * Update host, user, password, and database to match your MySQL setup.
 */
const mysql = require('mysql2/promise');

// Change these values to match your local MySQL installation
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '1234',
  database: process.env.DB_NAME || 'book_store',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

module.exports = pool;
