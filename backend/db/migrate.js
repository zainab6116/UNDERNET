require('../src/config/env');

const fs = require('fs');
const path = require('path');
const pool = require('../src/config/db');

async function runMigrations() {
    const client = await pool.connect();

    try {
        await client.query(`
            CREATE TABLE IF NOT EXISTS schema_migrations (
                id SERIAL PRIMARY KEY,
                filename TEXT UNIQUE NOT NULL,
                executed_at TIMESTAMPTZ DEFAULT NOW()
            )
        `);

        const folder = path.join(__dirname, 'migrations');

        const files = fs.readdirSync(folder)
            .filter(file => file.endsWith('.sql'))
            .sort();

        for (const file of files) {
            const result = await client.query(
                'SELECT id FROM schema_migrations WHERE filename = $1',
                [file]
            );

            if (result.rows.length > 0) {
                console.log(`Already applied: ${file}`);
                continue;
            }

            const sql = fs.readFileSync(
                path.join(folder, file),
                'utf8'
            );

            await client.query('BEGIN');

            try {
                await client.query(sql);

                await client.query(
                    'INSERT INTO schema_migrations (filename) VALUES ($1)',
                    [file]
                );

                await client.query('COMMIT');

                console.log(`Applied: ${file}`);
            } catch (error) {
                await client.query('ROLLBACK');
                throw error;
            }
        }

        console.log('Migrations completed!');
    } catch (error) {
        console.error('Migration failed:', error.message);
        process.exitCode = 1;
    } finally {
        client.release();
        await pool.end();
    }
}

runMigrations();
