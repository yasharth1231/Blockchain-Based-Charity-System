// backend/db.js
import mysql from "mysql2/promise";
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Database configuration with environment variables and defaults
const dbConfig = {
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "your password",
    database: process.env.DB_NAME || "charity_app",
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    acquireTimeout: 60000,
    timeout: 60000,
    reconnect: true
};

// Create connection pool with improved configuration
export const pool = mysql.createPool(dbConfig);

// Test database connection on startup
async function testConnection() {
    try {
        const connection = await pool.getConnection();
        console.log('✅ Database connected successfully');
        connection.release();
        return true;
    } catch (error) {
        console.error('❌ Database connection failed:', error.message);
        return false;
    }
}

// Initialize connection test
testConnection();

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('Closing database connection pool...');
    await pool.end();
    process.exit(0);
});

process.on('SIGTERM', async () => {
    console.log('Closing database connection pool...');
    await pool.end();
    process.exit(0);
});

export default pool;
