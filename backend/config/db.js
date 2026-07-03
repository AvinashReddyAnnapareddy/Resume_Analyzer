const mysql = require('mysql2/promise');
require('dotenv').config();

// Create a connection pool to MySQL
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'resume_analyzer_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Test the connection on startup
(async () => {
  try {
    const connection = await pool.getConnection();
    console.log('✅ Successfully connected to the MySQL Database!');
    connection.release();
  } catch (error) {
    console.error('❌ Database connection failed. Please check the following:');
    console.error('   1. Is your local MySQL Server running?');
    console.error('   2. Have you run the SQL script in MySQL Workbench to create `resume_analyzer_db`?');
    console.error(`   3. Is your DB password correct in backend/.env? (Currently trying password: "${process.env.DB_PASSWORD ? '******' : '(None set)'}")`);
    console.error('   Error Details:', error.message);
  }
})();

module.exports = pool;
