const mysql = require('mysql2');
const dotenv = require('dotenv');
const path = require('path');

const envName = process.env.NODE_ENV || 'development';
dotenv.config({ path: path.join(__dirname, `.env.${envName}`) });
dotenv.config({ path: path.join(__dirname, '.env') });

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  dateStrings: true, // Return dates as strings to avoid timezone shifts
  charset: 'utf8mb4'
});

// Convert pool to promise-based
const promisePool = pool.promise();

module.exports = promisePool;
