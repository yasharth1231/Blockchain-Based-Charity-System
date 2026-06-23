import mysql from 'mysql2/promise';

async function testConnection() {
  try {
    const pool = mysql.createPool({
      host: 'localhost',
      user: 'root',
      password: 'your password',
      database: 'charity_app'
    });

    const connection = await pool.getConnection();
    console.log('Database connection successful');

    // Test if tables exist
    const [tables] = await connection.execute("SHOW TABLES");
    console.log('Available tables:', tables.map(t => Object.values(t)[0]));

    // Test campaigns table
    const [campaigns] = await connection.execute("SELECT COUNT(*) as count FROM campaigns");
    console.log('Number of campaigns:', campaigns[0].count);

    connection.release();
    pool.end();
  } catch (error) {
    console.error('Database connection failed:', error.message);
  }
}

testConnection();
