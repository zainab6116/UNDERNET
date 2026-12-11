const { Pool } = require('pg');

const useSsl = process.env.DB_SSL !== 'false';

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: useSsl ? { rejectUnauthorized: false } : false,
    max: Number(process.env.DB_POOL_MAX) || 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000
});

// Without this listener, an error on an idle client (e.g. the database
// restarting) is an unhandled 'error' event and crashes the process.
pool.on('error', (error) => {
    console.error('Unexpected database pool error:', error.message);
});

pool.connect()
    .then((client) => {
        console.log('UNDERNET database connected successfully');
        client.release();
    })
    .catch((error) => {
        console.error('Database connection failed:', error.message);
    });

module.exports = pool;
